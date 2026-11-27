"use client";
import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { setReviewStatusAction, updateMessageAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/primitives";

export function ReviewToggle({ id, status }: { id: number; status: "visible" | "hidden" }) {
  const [busy, start] = useTransition();
  return (
    <button type="button" disabled={busy} onClick={() => start(async () => { await setReviewStatusAction(id, status === "visible" ? "hidden" : "visible"); })}
      className={buttonClass(status === "visible" ? "outline" : "primary", "sm")}>
      {busy ? <Loader2 size={14} className="animate-spin" /> : status === "visible" ? <EyeOff size={14} /> : <Eye size={14} />} {status === "visible" ? "Hide" : "Show again"}
    </button>
  );
}

export function MessageControls({ id, status, note }: { id: number; status: "new" | "in_progress" | "closed"; note: string | null }) {
  const [busy, start] = useTransition();
  const [s, setS] = useState(status);
  const [n, setN] = useState(note ?? "");
  const [saved, setSaved] = useState(false);
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await updateMessageAction(id, s, n); setSaved(!r.error); }); }}>
      <select aria-label="Status" value={s} onChange={(e) => { setS(e.target.value as typeof s); setSaved(false); }} className="h-9 rounded-full border border-line px-3 text-sm">
        <option value="new">New</option><option value="in_progress">In progress</option><option value="closed">Closed</option>
      </select>
      <input aria-label="Private note" value={n} onChange={(e) => { setN(e.target.value); setSaved(false); }} maxLength={1000} placeholder="Private note (e.g. replied on WhatsApp)"
        className="h-9 min-w-[14rem] flex-1 rounded-full border border-line px-3 text-sm outline-none focus:border-plum" />
      <button disabled={busy} className={buttonClass("primary", "sm")}>{busy ? <Loader2 size={14} className="animate-spin" /> : null} Save</button>
      {saved && <span className="text-xs text-[#1e6b3a]">Saved</span>}
    </form>
  );
}
