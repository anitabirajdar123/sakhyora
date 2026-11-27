"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/orders";

const clean = (m: string) => m.replace(/^.*?:\s*/, "");

/** Used by customers (cancel), sellers (accept → delivered) and admins (anything). The database decides who may do what. */
export async function updateOrderStatusAction(orderId: string, status: OrderStatus, note?: string, tracking?: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_order_status", { p_order: orderId, p_status: status, p_note: note || null, p_tracking: tracking || null });
  revalidatePath("/orders"); revalidatePath(`/orders/${orderId}`); revalidatePath("/seller/orders"); revalidatePath("/admin/orders");
  return error ? { error: clean(error.message) } : {};
}

export async function submitReviewAction(itemId: number, rating: number, body: string): Promise<{ error?: string }> {
  if (!(rating >= 1 && rating <= 5)) return { error: "Choose 1 to 5 stars." };
  if (body.length > 1000) return { error: "Keep the review under 1000 characters." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_review", { p_item: itemId, p_rating: rating, p_body: body });
  revalidatePath("/orders");
  return error ? { error: clean(error.message) } : {};
}
