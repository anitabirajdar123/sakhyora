"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL, isConfigured } from "@/lib/supabase/config";
import {
  contactSchema, fieldErrors, forgotSchema, loginSchema, profileSchema, registerSchema, resetSchema, safeNext, type FormState,
} from "@/lib/validation";

const NOT_READY: FormState = { ok: false, message: "Accounts are not switched on yet: the database is not connected. See README → Connect Supabase." };
const values = (fd: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")]));

/** Turn Supabase's technical messages into plain ones. */
function friendly(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/email not confirmed/i.test(msg)) return "Please confirm your email first — check your inbox for our link.";
  if (/already registered|already been registered/i.test(msg)) return "An account with this email already exists. Try logging in.";
  if (/rate limit|too many/i.test(msg)) return "Too many attempts. Please wait a few minutes and try again.";
  if (/same.*password|different from the old/i.test(msg)) return "Choose a password different from your old one.";
  return "Something went wrong. Please try again.";
}

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const kept = values(fd, ["full_name", "phone", "email"]);
  if (!isConfigured) return { ...NOT_READY, values: kept };
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values: kept };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name, phone: parsed.data.phone },
      emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(safeNext(fd.get("next")))}`,
    },
  });
  if (error) return { ok: false, message: friendly(error.message), values: kept };
  // Supabase hides whether an email is taken: a "user" with no identities means it already exists.
  if (data.user && data.user.identities?.length === 0) return { ok: false, message: friendly("already registered"), values: kept };
  if (!data.session) return { ok: true, message: `Almost done! We sent a confirmation link to ${parsed.data.email}. Open it to activate your account.` };
  const next = safeNext(fd.get("next"));
  redirect(next === "/account" ? "/account?welcome=1" : next);
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const kept = values(fd, ["email"]);
  if (!isConfigured) return { ...NOT_READY, values: kept };
  const parsed = loginSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values: kept };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, message: friendly(error.message), values: kept };
  redirect(safeNext(fd.get("next")));
}

export async function logoutAction() {
  if (isConfigured) { const supabase = await createClient(); await supabase.auth.signOut(); }
  redirect("/");
}

export async function forgotPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!isConfigured) return NOT_READY;
  const parsed = forgotSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values: values(fd, ["email"]) };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${SITE_URL}/auth/callback?next=/reset-password` });
  // Same answer whether or not the email exists, so nobody can test which emails have accounts.
  return { ok: true, message: `If ${parsed.data.email} has an account, a reset link is on its way. It works once and expires in an hour.` };
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!isConfigured) return NOT_READY;
  const parsed = resetSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "This reset link has expired. Please ask for a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, message: friendly(error.message) };
  redirect("/account?reset=1");
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const kept = values(fd, ["full_name", "phone", "city", "pincode"]);
  if (!isConfigured) return { ...NOT_READY, values: kept };
  const parsed = profileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values: kept };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");
  const { error } = await supabase.from("profiles").update({
    full_name: parsed.data.full_name, phone: parsed.data.phone ?? null, city: parsed.data.city ?? null, pincode: parsed.data.pincode ?? null,
  }).eq("id", user.id);
  if (error) return { ok: false, message: "Could not save your details. Please try again.", values: kept };
  revalidatePath("/account");
  return { ok: true, message: "Your details are saved.", values: kept };
}

export async function contactAction(_: FormState, fd: FormData): Promise<FormState> {
  const kept = values(fd, ["name", "email", "phone", "topic", "message"]);
  const parsed = contactSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    if (errors.website) return { ok: true, message: "Thank you! We will reply within one working day." }; // bot: pretend success
    return { ok: false, errors, values: kept };
  }
  if (!isConfigured) return { ...NOT_READY, values: kept };
  const supabase = await createClient();
  const d = parsed.data;
  const { error } = await supabase.rpc("submit_contact", { p_name: d.name, p_email: d.email, p_phone: d.phone ?? "", p_topic: d.topic, p_message: d.message });
  if (error) return { ok: false, message: /too many/i.test(error.message) ? "Too many messages. Please try again in an hour." : "Could not send your message. Please try again.", values: kept };
  return { ok: true, message: `Thank you, ${d.name.split(" ")[0]}! We received your message and will reply to ${d.email} within one working day.` };
}
