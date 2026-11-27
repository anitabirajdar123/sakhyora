import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { loadOrder } from "@/lib/order-load";
import { OrderView } from "@/components/orders/OrderView";
import { OrderActions } from "@/components/orders/OrderActions";

export const metadata: Metadata = { title: "Admin · Order", robots: { index: false } };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const d = await loadOrder((await params).id);
  if (!d) notFound();
  return (
    <div className="space-y-4">
      <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm font-medium text-plum hover:text-pink"><ArrowLeft size={15} aria-hidden /> All orders</Link>
      <OrderView {...d} showMoney actions={<OrderActions orderId={d.order.id} status={d.order.status} role="admin" refund={d.order.refund_status} />} />
    </div>
  );
}
