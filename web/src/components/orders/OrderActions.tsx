"use client";
import { useState, useTransition } from "react";
import { Loader2, X } from "lucide-react";
import { updateOrderStatusAction } from "@/app/orders/actions";
import { markRefundedAction } from "@/app/admin/actions";
import { ORDER_STATUS_LABEL, SELLER_NEXT, type OrderStatus } from "@/lib/orders";
import { buttonClass } from "@/components/ui/primitives";

const ALL: OrderStatus[] = ["placed", "accepted", "packed", "shipped", "delivered", "cancelled"];

export function OrderActions({ orderId, status, role, refund }: { orderId: string; status: OrderStatus; role: "customer" | "seller" | "admin"; refund?: string }) {
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [tracking, setTracking] = useState("");
  const [adminTo, setAdminTo] = useState<OrderStatus>(status);

  const go = (to: OrderStatus, note?: string, track?: string) => start(async () => {
    setErr(null);
    const r = await updateOrderStatusAction(orderId, to, note, track);
    if (r.error) setErr(r.error); else { setCancelling(false); setReason(""); }
  });

  const canCancel = role === "admin" ? status !== "cancelled"
    : role === "seller" ? ["placed", "accepted", "packed"].includes(status)
    : ["placed", "accepted"].includes(status);
  const next = role === "seller" ? SELLER_NEXT[status] ?? [] : [];
  const needsTracking = next.some((n) => n.tracking);

  return (
    <div className="space-y-3">
      {role === "seller" && next.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {needsTracking && <input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={200} placeholder="Courier & tracking no. (optional)"
            aria-label="Tracking details" className="h-9 min-w-[14rem] flex-1 rounded-full border border-line px-3 text-sm outline-none focus:border-plum" />}
          {next.map((n) => (
            <button key={n.status} type="button" disabled={busy} onClick={() => go(n.status, undefined, n.tracking ? tracking : undefined)} className={buttonClass("primary", "sm")}>
              {busy && <Loader2 size={14} className="animate-spin" aria-hidden />} {n.label}
            </button>
          ))}
        </div>
      )}

      {role === "admin" && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm font-semibold" htmlFor={`st-${orderId}`}>Set status</label>
          <select id={`st-${orderId}`} value={adminTo} onChange={(e) => setAdminTo(e.target.value as OrderStatus)} className="h-9 rounded-full border border-line px-3 text-sm">
            {ALL.filter((s) => s !== "cancelled").map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </select>
          <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Note / tracking (optional)" aria-label="Note"
            className="h-9 min-w-[12rem] flex-1 rounded-full border border-line px-3 text-sm outline-none focus:border-plum" />
          <button type="button" disabled={busy || adminTo === status} onClick={() => go(adminTo, tracking, tracking)} className={buttonClass("primary", "sm")}>Update</button>
          {refund === "due" && (
            <button type="button" disabled={busy} className={buttonClass("accent", "sm")}
              onClick={() => start(async () => { const r = await markRefundedAction(orderId); if (r.error) setErr(r.error); })}>Mark refund sent</button>
          )}
        </div>
      )}

      {canCancel && (cancelling ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-pink-soft/50 p-3">
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} autoFocus placeholder="Reason for cancelling"
            aria-label="Reason for cancelling" className="h-9 min-w-[14rem] flex-1 rounded-full border border-line bg-white px-3 text-sm outline-none focus:border-plum" />
          <button type="button" disabled={busy || reason.trim().length < 3} onClick={() => go("cancelled", reason)} className={buttonClass("accent", "sm")}>Confirm cancel</button>
          <button type="button" onClick={() => setCancelling(false)} className={buttonClass("ghost", "sm")}>Keep order</button>
        </div>
      ) : (
        <button type="button" onClick={() => setCancelling(true)} className="inline-flex items-center gap-1 text-sm font-semibold text-pink hover:underline">
          <X size={15} aria-hidden /> Cancel order
        </button>
      ))}
      {err && <p className="text-sm text-pink">{err}</p>}
    </div>
  );
}
