"use client";
import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/actions";
import { Field, FormAlert, PasswordField, SubmitButton } from "@/components/ui/form";
import type { FormState } from "@/lib/validation";

const init: FormState = {};

export function LoginForm({ next }: { next?: string }) {
  const [s, act] = useActionState(loginAction, init);
  return (
    <form action={act} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? "/account"} />
      <FormAlert ok={s.ok} message={s.message} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={s.values?.email} error={s.errors?.email} />
      <div>
        <PasswordField label="Password" name="password" autoComplete="current-password" required error={s.errors?.password} />
        <Link href="/forgot-password" className="mt-2 inline-block text-sm font-medium text-plum hover:text-pink">Forgot password?</Link>
      </div>
      <SubmitButton pending="Logging in…">Log in</SubmitButton>
      <p className="text-center text-sm text-muted">New to SAKHYORA? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-plum hover:text-pink">Create an account</Link></p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [s, act] = useActionState(registerAction, init);
  if (s.ok) return <FormAlert ok message={s.message} />;
  return (
    <form action={act} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? "/account"} />
      <FormAlert ok={s.ok} message={s.message} />
      <Field label="Full name" name="full_name" autoComplete="name" required defaultValue={s.values?.full_name} error={s.errors?.full_name} />
      <Field label="Mobile number" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="10-digit mobile"
        required defaultValue={s.values?.phone} error={s.errors?.phone} hint="For order and delivery updates. Never shown to other users." />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={s.values?.email} error={s.errors?.email} />
      <div className="grid gap-5 sm:grid-cols-2">
        <PasswordField label="Password" name="password" autoComplete="new-password" required error={s.errors?.password} hint="8+ characters, a letter and a number" />
        <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" required error={s.errors?.confirm} />
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm text-ink/85">
          <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-[#5A0B4F]" />
          <span>I agree to the <Link href="/terms" className="font-semibold text-plum underline-offset-2 hover:underline">Terms &amp; Conditions</Link> and <Link href="/privacy" className="font-semibold text-plum underline-offset-2 hover:underline">Privacy Policy</Link>.</span>
        </label>
        {s.errors?.terms && <p className="mt-1.5 text-sm text-pink">{s.errors.terms}</p>}
      </div>
      <SubmitButton pending="Creating your account…">Create account</SubmitButton>
      <p className="text-center text-sm text-muted">Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-plum hover:text-pink">Log in</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [s, act] = useActionState(forgotPasswordAction, init);
  if (s.ok) return <FormAlert ok message={s.message} />;
  return (
    <form action={act} className="space-y-5" noValidate>
      <FormAlert ok={s.ok} message={s.message} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={s.values?.email} error={s.errors?.email} />
      <SubmitButton pending="Sending…">Send reset link</SubmitButton>
      <p className="text-center text-sm text-muted"><Link href="/login" className="font-semibold text-plum hover:text-pink">Back to login</Link></p>
    </form>
  );
}

export function ResetForm() {
  const [s, act] = useActionState(resetPasswordAction, init);
  return (
    <form action={act} className="space-y-5" noValidate>
      <FormAlert ok={s.ok} message={s.message} />
      <PasswordField label="New password" name="password" autoComplete="new-password" required error={s.errors?.password} hint="8+ characters, a letter and a number" />
      <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" required error={s.errors?.confirm} />
      <SubmitButton pending="Saving…">Save new password</SubmitButton>
    </form>
  );
}
