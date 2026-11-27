import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/session";
import { productImageUrl, rupees } from "@/lib/catalog";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, type OrderRow } from "@/lib/orders";
import { StatusPill } from "@/components/orders/OrderView";
import { OrderActions } from "@/components/orders/OrderActions";

export const metadata: Metadata = { title: "Orders", robots: { index: false } };

type Row = OrderRow & { order_items: { title: string; image: string | null; qty: number; price_paise: number; variant_label: string | null }[]; checkouts: { payment_status: string } | null };
const TABS = [["open", "To do"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]] as const;

export default async function SellerOrders({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const seller = await requireSeller("/seller/orders");
  const tab = (await searchParams).tab ?? "open";
  const supabase = await createClient();
  let q = supabase.from("orders").select("*, order_items(title, image, qty, price_paise, variant_label), checkouts(payment_status)").eq("seller_id", seller.id).order("created_at", { ascending: false }).limit(100);
  q = tab === "open" ? q.in("status", ["placed", "accepted", "packed"]) : q.eq("status", tab);
  const { data } = await q;
  const rows = (data ?? []) as Row[];
  const { data: earned } = await supabase.from("orders").select("seller_payout_paise").eq("seller_id", seller.id).eq("status", "delivered");
  const earnings = (earned ?? []).reduce((s, r) => s + r.seller_payout_paise, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-semibold text-plum">Orders</h1>
        <div className="card px-5 py-3 text-right"><p className="text-xs font-semibold uppercase tracking-wider text-muted">Earned from delivered orders</p><p className="text-2xl font-bold text-plum">{rupees(earnings)}</p></div>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => <Link key={k} href={`/seller/orders?tab=${k}`} className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === k ? "bg-plum text-cream" : "bg-white ring-1 ring-line"}`}>{l}</Link>)}
      </div>
      {rows.length === 0 ? <p className="card p-8 text-center text-muted">{tab === "open" ? "No new orders right now." : `No ${ORDER_STATUS_LABEL[tab as "shipped"]?.toLowerCase() ?? ""} orders.`}</p> : (
        <ul className="space-y-4">
          {rows.map((o) => (
            <li key={o.id} className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono font-semibold text-plum">{o.order_no}</span>
                <StatusPill status={o.status} />
                <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-plum">{PAYMENT_LABEL[o.checkouts?.payment_status ?? ""] ?? ""}</span>
                <span className="ml-auto text-xs text-muted">{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              </div>
              <ul className="space-y-2">
                {o.order_items.map((it, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {it.image && <img src={productImageUrl(it.image)!} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <span className="flex-1 font-medium">{it.title}{it.variant_label && <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-bold text-plum">{it.variant_label}</span>}</span><span className="text-muted">× {it.qty}</span><span className="font-semibold">{rupees(it.price_paise * it.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="grid gap-3 rounded-xl bg-cream/50 p-4 text-sm sm:grid-cols-2">
                <div><p className="font-semibold">{o.ship_name}</p><p className="flex gap-1 text-muted"><MapPin size={14} className="mt-0.5 shrink-0" /> {o.ship_address}</p>
                  <p className="flex gap-1 text-muted"><Phone size={14} className="mt-0.5" /> {o.ship_phone}</p></div>
                <dl className="space-y-1">
                  <div className="flex justify-between"><dt className="text-muted">Order total</dt><dd>{rupees(o.total)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">SAKHYORA commission</dt><dd>−{rupees(o.commission_paise)}</dd></div>
                  <div className="flex justify-between font-semibold"><dt>You receive</dt><dd className="text-plum">{rupees(o.seller_payout_paise)}</dd></div>
                </dl>
              </div>
              {o.tracking && <p className="text-sm text-muted">Tracking: {o.tracking}</p>}
              {o.cancel_reason && <p className="text-sm text-pink">Cancelled: {o.cancel_reason}</p>}
              {!["delivered", "cancelled"].includes(o.status) && <OrderActions orderId={o.id} status={o.status} role="seller" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
