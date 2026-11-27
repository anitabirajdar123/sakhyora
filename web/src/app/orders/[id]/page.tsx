import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireMe } from "@/lib/session";
import { loadOrder } from "@/lib/order-load";
import { OrderView } from "@/components/orders/OrderView";
import { OrderActions } from "@/components/orders/OrderActions";
import { ReviewForm } from "@/components/orders/ReviewForm";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireMe(`/orders/${id}`);
  const d = await loadOrder(id);
  if (!d || d.order.customer_id !== me.id) notFound();
  const supabase = await createClient();
  const { data: mine } = await supabase.from("reviews").select("order_item_id, rating, body").in("order_item_id", d.items.map((i) => i.id));
  const reviewOf = new Map((mine ?? []).map((r) => [r.order_item_id, r]));
  const delivered = d.order.status === "delivered";

  return (
    <div className="container-page space-y-4 py-10">
      <Link href="/orders" className="inline-flex items-center gap-1 text-sm font-medium text-plum hover:text-pink"><ArrowLeft size={15} aria-hidden /> My orders</Link>
      <OrderView {...d}
        actions={["placed", "accepted"].includes(d.order.status) ? <OrderActions orderId={d.order.id} status={d.order.status} role="customer" /> : undefined}
        itemExtra={delivered ? (it) => <ReviewForm itemId={it.id} existing={reviewOf.get(it.id)} /> : undefined} />
      {d.order.refund_status === "due" && <p className="card p-4 text-sm text-muted">Your refund of the amount paid online is being processed. It usually reaches your account in 5–7 working days.</p>}
    </div>
  );
}
