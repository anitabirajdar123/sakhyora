"use client";
import { useState, useTransition } from "react";
import { Check, Loader2, Pause, X } from "lucide-react";
import { reviewSellerAction, setRoleAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/primitives";

export function SellerStatusButtons({ id, status }: { id: string; status: string }) {
  const [busy, start] = useTransition();
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<null | "rejected" | "suspended">(null);
  const [err, setErr] = useState<string | null>(null);
  const run = (s: "approved" | "rejected" | "suspended") => start(async () => { setErr(null); const r = await reviewSellerAction(id, s, note); if (r.error) setErr(r.error); else setMode(null); });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && <button type="button" disabled={busy} onClick={() => run("approved")} className={buttonClass("primary", "sm")}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {status === "pending" ? "Approve shop" : "Re-activate"}</button>}
        {status === "pending" && <button type="button" onClick={() => setMode("rejected")} className={buttonClass("outline", "sm")}><X size={14} /> Ask for changes</button>}
        {status === "approved" && <button type="button" onClick={() => setMode("suspended")} className={buttonClass("outline", "sm")}><Pause size={14} /> Suspend shop</button>}
      </div>
      {mode && (
        <div className="flex flex-wrap gap-2">
          <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} aria-label="Reason"
            placeholder={mode === "suspended" ? "Why is the shop suspended? (seller sees this)" : "What should she change? (seller sees this)"}
            className="h-9 min-w-[16rem] flex-1 rounded-full border border-line px-3 text-sm outline-none focus:border-plum" />
          <button type="button" disabled={busy || note.trim().length < 3} onClick={() => run(mode)} className={buttonClass("accent", "sm")}>Confirm</button>
          <button type="button" onClick={() => setMode(null)} className={buttonClass("ghost", "sm")}>Back</button>
        </div>
      )}
      {err && <p className="text-sm text-pink">{err}</p>}
    </div>
  );
}

export function RoleSelect({ userId, role, self }: { userId: string; role: string; self: boolean }) {
  const [busy, start] = useTransition();
  const [value, setValue] = useState(role);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col">
      <select aria-label="Role" value={value} disabled={busy || self}
        onChange={(e) => { const r = e.target.value as "customer" | "seller" | "admin"; const old = value; setValue(r);
          start(async () => { const res = await setRoleAction(userId, r); if (res.error) { setErr(res.error); setValue(old); } else setErr(null); }); }}
        className={`h-9 rounded-full border px-3 text-sm font-semibold ${value === "admin" ? "border-plum bg-plum text-cream" : value === "seller" ? "border-gold bg-gold-soft text-plum" : "border-line bg-white"}`}>
        <option value="customer">Customer</option><option value="seller">Seller</option><option value="admin">Admin</option>
      </select>
      {err && <span className="mt-1 max-w-[14rem] text-xs text-pink">{err}</span>}
    </span>
  );
}
