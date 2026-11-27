import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";
import type { Seller } from "@/lib/catalog";

export interface Me { id: string; email: string | null; full_name: string; role: "customer" | "seller" | "admin"; phone: string | null }

/** The signed-in person (once per request), or null. */
export const getMe = cache(async (): Promise<Me | null> => {
  if (!isConfigured) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("full_name, role, phone").eq("id", user.id).maybeSingle();
  return { id: user.id, email: user.email ?? null, full_name: data?.full_name ?? "", role: data?.role ?? "customer", phone: data?.phone ?? null };
});

export async function requireMe(next: string): Promise<Me> {
  const me = await getMe();
  if (!me) redirect(`/login?next=${encodeURIComponent(next)}`);
  return me;
}

export async function requireAdmin(): Promise<Me> {
  const me = await requireMe("/admin");
  if (me.role !== "admin") redirect("/");
  return me;
}

/** The signed-in person's own shop (any status), or null. */
export const getMySeller = cache(async (): Promise<Seller | null> => {
  const me = await getMe();
  if (!me) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("sellers").select("*").eq("id", me.id).maybeSingle();
  return (data as Seller) ?? null;
});

export async function cartCount(): Promise<number> {
  const me = await getMe();
  if (!me) return 0;
  const supabase = await createClient();
  const { data } = await supabase.from("cart_items").select("qty");
  return (data ?? []).reduce((s, r) => s + (r.qty as number), 0);
}

/** The signed-in person's shop, or a redirect to log in / apply. */
export async function requireSeller(next = "/seller"): Promise<Seller> {
  await requireMe(next);
  const seller = await getMySeller();
  if (!seller) redirect("/seller/register");
  return seller;
}
