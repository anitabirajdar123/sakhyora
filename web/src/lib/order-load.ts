import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { OrderRow } from "@/lib/orders";
import type { OrderEvent, OrderItem } from "@/components/orders/OrderView";

/** One order with its items, history, payment status and shop name. Row-level security decides who may see it. */
export async function loadOrder(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
  if (!order) return null;
  const [{ data: items }, { data: events }, { data: checkout }, { data: seller }] = await Promise.all([
    supabase.from("order_items").select("id, title, image, price_paise, qty, product_id, variant_label").eq("order_id", id).order("id"),
    supabase.from("order_events").select("status, note, created_at").eq("order_id", id).order("created_at"),
    supabase.from("checkouts").select("payment_status, payment_method").eq("id", order.checkout_id).maybeSingle(),
    supabase.from("sellers").select("shop_name, slug").eq("id", order.seller_id).maybeSingle(),
  ]);
  return {
    order: order as OrderRow, items: (items ?? []) as OrderItem[], events: (events ?? []) as OrderEvent[],
    payment: checkout?.payment_status as string | undefined, shop: seller?.shop_name as string | undefined,
  };
}
