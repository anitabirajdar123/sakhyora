import { Check, MapPin, Phone, Truck } from "lucide-react";
import { productImageUrl, rupees } from "@/lib/catalog";
import { ORDER_STATUS_LABEL, ORDER_STEPS, ORDER_TONE, PAYMENT_LABEL, type OrderRow, type OrderStatus } from "@/lib/orders";
import type { ReactNode } from "react";

export interface OrderItem { id: number; title: string; image: string | null; price_paise: number; qty: number; product_id: string | null; variant_label: string | null }
export interface OrderEvent { status: OrderStatus; note: string | null; created_at: string }

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_TONE[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
}

/** Progress bar placed → delivered. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "cancelled" || status === "pending_payment") return null;
  const at = ORDER_STEPS.indexOf(status);
  return (
    <ol className="flex items-center" aria-label="Order progress">
      {ORDER_STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 items-center last:flex-none">
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= at ? "bg-plum text-cream" : "bg-line text-muted"}`} aria-current={i === at ? "step" : undefined}>
            {i < at ? <Check size={15} aria-hidden /> : i + 1}
          </span>
          <span className={`ml-2 hidden text-xs font-semibold sm:inline ${i <= at ? "text-plum" : "text-muted"}`}>{ORDER_STATUS_LABEL[s]}</span>
          {i < ORDER_STEPS.length - 1 && <span className={`mx-2 h-0.5 flex-1 rounded ${i < at ? "bg-plum" : "bg-line"}`} />}
        </li>
      ))}
    </ol>
  );
}

/** Full order page body (customer, seller and admin views). */
export function OrderView({ order, items, events, payment, shop, actions, itemExtra, showMoney = false }: {
  order: OrderRow; items: OrderItem[]; events: OrderEvent[]; payment?: string; shop?: string;
  actions?: ReactNode; itemExtra?: (item: OrderItem) => ReactNode; showMoney?: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">Order</p>
          <h1 className="font-mono text-3xl font-semibold text-plum">{order.order_no}</h1>
          <p className="text-sm text-muted">Placed {new Date(order.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}{shop ? ` · from ${shop}` : ""}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={order.status} />
          {payment && <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-plum">{PAYMENT_LABEL[payment] ?? payment}</span>}
          {order.refund_status !== "none" && <span className="rounded-full bg-pink-soft px-2.5 py-1 text-xs font-semibold text-[#a3123f]">Refund {order.refund_status}</span>}
        </div>
      </div>

      <div className="card space-y-5 p-6">
        <OrderProgress status={order.status} />
        {order.status === "cancelled" && order.cancel_reason && <p className="rounded-xl bg-pink-soft/60 p-3 text-sm text-[#a3123f]">Cancelled: {order.cancel_reason}</p>}
        {order.tracking && <p className="flex items-center gap-2 rounded-xl bg-cream p-3 text-sm"><Truck size={16} className="text-plum" aria-hidden /> {order.tracking}</p>}
        {actions}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-6">
          <h2 className="mb-2 text-xl font-semibold text-plum">Items</h2>
          <ul className="divide-y divide-line">
            {items.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center gap-4 py-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {it.image && <img src={productImageUrl(it.image)!} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1"><p className="font-semibold text-ink">{it.title}</p>{it.variant_label && <p className="text-sm font-medium text-ink/80">{it.variant_label}</p>}<p className="text-sm text-muted">{rupees(it.price_paise)} × {it.qty}</p></div>
                <p className="font-semibold">{rupees(it.price_paise * it.qty)}</p>
                {itemExtra && <div className="w-full">{itemExtra(it)}</div>}
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Items</dt><dd>{rupees(order.items_total)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.delivery_fee ? rupees(order.delivery_fee) : "Free"}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-[#1e6b3a]"><dt>Discount</dt><dd>−{rupees(order.discount)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd className="text-plum">{rupees(order.total)}</dd></div>
            {showMoney && <>
              <div className="flex justify-between text-muted"><dt>SAKHYORA commission</dt><dd>−{rupees(order.commission_paise)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Seller receives</dt><dd>{rupees(order.seller_payout_paise)}</dd></div>
            </>}
          </dl>
        </section>
        <div className="space-y-6">
          <section className="card p-6 text-sm">
            <h2 className="mb-3 text-xl font-semibold text-plum">Delivery</h2>
            <p className="font-semibold text-ink">{order.ship_name}</p>
            <p className="mt-1 flex gap-2 text-muted"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden /> {order.ship_address}</p>
            <p className="mt-1 flex gap-2 text-muted"><Phone size={15} className="mt-0.5 shrink-0" aria-hidden /> {order.ship_phone}</p>
          </section>
          <section className="card p-6 text-sm">
            <h2 className="mb-3 text-xl font-semibold text-plum">History</h2>
            <ol className="space-y-3 border-l-2 border-line pl-4">
              {events.map((e, i) => (
                <li key={i}><p className="font-semibold text-ink">{ORDER_STATUS_LABEL[e.status]}</p>
                  {e.note && <p className="text-muted">{e.note}</p>}
                  <p className="text-xs text-muted">{new Date(e.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p></li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
