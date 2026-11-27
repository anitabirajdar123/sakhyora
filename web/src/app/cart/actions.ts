"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";

/** Add to cart (add = true) or set the quantity (0 removes). Returns a plain message on failure. */
export async function cartSetAction(productId: string, qty: number, add: boolean): Promise<{ ok: boolean; error?: string; needLogin?: boolean }> {
  if (!isConfigured) return { ok: false, error: "The shop is not connected yet." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, needLogin: true };
  const { error } = await supabase.rpc("cart_set", { p_product: productId, p_qty: qty, p_add: add });
  if (error) return { ok: false, error: error.message.replace(/^.*?:\s*/, "") };
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}
