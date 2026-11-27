"use client";
import { useState, useTransition } from "react";
import { Loader2, Pencil, Plus } from "lucide-react";
import { saveCouponAction, type CouponInput } from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/primitives";
import { rupees } from "@/lib/catalog";

export interface CouponRow {
  code: string; description: string | null; kind: "percent" | "flat"; value: number; min_order_paise: number; max_discount_paise: number | null;
  starts_at: string | null; ends_at: string | null; usage_limit: number | null; per_user_limit: number; active: boolean; used: number;
}

const local = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
const blank: CouponInput = { code: "", description: "", kind: "percent", value: 10, min_order: null, max_discount: null, starts_at: "", ends_at: "", usage_limit: null, per_user_limit: 1, active: true };

export function CouponEditor({ coupons }: { coupons: CouponRow[] }) {
  const [f, setF] = useState<CouponInput | null>(null);
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const input = "h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-plum";
  const num = (v: string) => (v === "" ? null : Number(v));

  const edit = (c: CouponRow) => setF({
    code: c.code, description: c.description ?? "", kind: c.kind, value: c.kind === "percent" ? c.value : c.value / 100,
    min_order: c.min_order_paise ? c.min_order_paise / 100 : null, max_discount: c.max_discount_paise ? c.max_discount_paise / 100 : null,
    starts_at: local(c.starts_at), ends_at: local(c.ends_at), usage_limit: c.usage_limit, per_user_limit: c.per_user_limit, active: c.active,
  });
  const save = (c: CouponInput) => start(async () => { const r = await saveCouponAction(c); setMsg(r.error ? { ok: false, t: r.error } : { ok: true, t: `${c.code.toUpperCase()} saved.` }); if (!r.error) setF(null); });

  return (
    <div className="space-y-6">
      {msg && <p className={`text-sm ${msg.ok ? "text-[#1e6b3a]" : "text-pink"}`}>{msg.t}</p>}
      {!f && <button type="button" onClick={() => { setF(blank); setMsg(null); }} className={buttonClass("primary", "md")}><Plus size={16} /> New coupon</button>}
      {f && (
        <form className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => { e.preventDefault(); save(f); }}>
          <label className="sm:col-span-2"><span className="mb-1 block text-sm font-semibold">Code</span>
            <input className={`${input} font-mono uppercase`} value={f.code} maxLength={20} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} placeholder="DIWALI20" /></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-sm font-semibold">Description (for you)</span>
            <input className={input} value={f.description} maxLength={120} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Diwali sale" /></label>
          <label><span className="mb-1 block text-sm font-semibold">Type</span>
            <select className={input} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as "percent" | "flat" })}><option value="percent">% off</option><option value="flat">₹ off</option></select></label>
          <label><span className="mb-1 block text-sm font-semibold">{f.kind === "percent" ? "Percent" : "Amount (₹)"}</span>
            <input type="number" min={1} className={input} value={f.value} onChange={(e) => setF({ ...f, value: Number(e.target.value) })} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Min. order (₹)</span>
            <input type="number" min={0} className={input} value={f.min_order ?? ""} onChange={(e) => setF({ ...f, min_order: num(e.target.value) })} placeholder="None" /></label>
          <label><span className="mb-1 block text-sm font-semibold">Max. discount (₹)</span>
            <input type="number" min={1} className={input} value={f.max_discount ?? ""} onChange={(e) => setF({ ...f, max_discount: num(e.target.value) })} placeholder="No cap" /></label>
          <label><span className="mb-1 block text-sm font-semibold">Starts</span><input type="datetime-local" className={input} value={f.starts_at} onChange={(e) => setF({ ...f, starts_at: e.target.value })} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Ends</span><input type="datetime-local" className={input} value={f.ends_at} onChange={(e) => setF({ ...f, ends_at: e.target.value })} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Total uses</span>
            <input type="number" min={1} className={input} value={f.usage_limit ?? ""} onChange={(e) => setF({ ...f, usage_limit: num(e.target.value) })} placeholder="Unlimited" /></label>
          <label><span className="mb-1 block text-sm font-semibold">Uses per customer</span>
            <input type="number" min={1} max={100} className={input} value={f.per_user_limit} onChange={(e) => setF({ ...f, per_user_limit: Number(e.target.value) })} /></label>
          <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="h-4 w-4 accent-[#5A0B4F]" /> Active</label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <button disabled={busy} className={buttonClass("primary", "md")}>{busy && <Loader2 size={15} className="animate-spin" />} Save coupon</button>
            <button type="button" onClick={() => setF(null)} className={buttonClass("ghost", "md")}>Cancel</button>
          </div>
        </form>
      )}
      {coupons.length === 0 ? <p className="card p-8 text-center text-muted">No coupons yet. Create one for a festival sale or a first-order offer.</p> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted"><tr><th className="p-4">Code</th><th>Discount</th><th>Rules</th><th>Valid</th><th>Used</th><th>Status</th><th /></tr></thead>
            <tbody className="divide-y divide-line">
              {coupons.map((c) => (
                <tr key={c.code}>
                  <td className="p-4"><span className="font-mono font-bold text-plum">{c.code}</span>{c.description && <span className="block text-xs text-muted">{c.description}</span>}</td>
                  <td className="font-semibold">{c.kind === "percent" ? `${c.value}%` : rupees(c.value)}{c.max_discount_paise ? <span className="block text-xs font-normal text-muted">up to {rupees(c.max_discount_paise)}</span> : null}</td>
                  <td className="text-xs text-muted">{c.min_order_paise ? `Min ${rupees(c.min_order_paise)} · ` : ""}{c.per_user_limit}× per customer</td>
                  <td className="text-xs text-muted">{c.ends_at ? `till ${new Date(c.ends_at).toLocaleDateString("en-IN")}` : "No end date"}</td>
                  <td>{c.used}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</td>
                  <td>
                    <button type="button" disabled={busy} onClick={() => save({ ...toInput(c), active: !c.active })}
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.active ? "bg-[#ecf7ef] text-[#1e6b3a]" : "bg-[#eee] text-muted"}`} aria-label={c.active ? `Turn off ${c.code}` : `Turn on ${c.code}`}>
                      {c.active ? "Active" : "Off"}
                    </button>
                  </td>
                  <td className="pr-4 text-right"><button type="button" onClick={() => { edit(c); setMsg(null); }} className="grid h-8 w-8 place-items-center rounded-full text-plum hover:bg-plum/5" aria-label={`Edit ${c.code}`}><Pencil size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function toInput(c: CouponRow): CouponInput {
  return {
    code: c.code, description: c.description ?? "", kind: c.kind, value: c.kind === "percent" ? c.value : c.value / 100,
    min_order: c.min_order_paise ? c.min_order_paise / 100 : null, max_discount: c.max_discount_paise ? c.max_discount_paise / 100 : null,
    starts_at: local(c.starts_at), ends_at: local(c.ends_at), usage_limit: c.usage_limit, per_user_limit: c.per_user_limit, active: c.active,
  };
}
