"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { error?: string };
const clean = (m: string) => m.replace(/^.*?:\s*/, "");

export async function reviewSellerAction(sellerId: string, status: "approved" | "rejected" | "suspended", note: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_seller_status", { p_seller: sellerId, p_status: status, p_note: note || null });
  revalidatePath("/admin");
  return error ? { error: clean(error.message) } : {};
}

export async function reviewProductAction(productId: string, status: "live" | "rejected" | "hidden", note: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_product_status", { p_id: productId, p_status: status, p_note: note || null });
  revalidatePath("/admin");
  revalidatePath("/shop");
  return error ? { error: clean(error.message) } : {};
}

export async function setFeaturedAction(productId: string, featured: boolean): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_featured", { p_id: productId, p_featured: featured });
  revalidatePath("/admin");
  revalidatePath("/");
  return error ? { error: clean(error.message) } : {};
}

/** A 5-minute link to view a private seller document. */
export async function documentLinkAction(path: string): Promise<{ url?: string; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("seller-docs").createSignedUrl(path, 300);
  return error ? { error: clean(error.message) } : { url: data.signedUrl };
}
