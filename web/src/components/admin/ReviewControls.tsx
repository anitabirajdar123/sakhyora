"use client";
import { useState, useTransition } from "react";
import { Check, ExternalLink, Loader2, Star, X } from "lucide-react";
import { documentLinkAction, reviewProductAction, reviewSellerAction, setFeaturedAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/primitives";

export function ReviewControls({ kind, id, approveLabel = "Approve" }: { kind: "seller" | "product"; id: string; approveLabel?: string }) {
  const [busy, start] = useTransition();
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const run = (status: "approved" | "rejected" | "live") => start(async () => {
    setErr(null);
    const r = kind === "seller"
      ? await reviewSellerAction(id, status === "live" ? "approved" : (status as "approved" | "rejected"), note)
      : await reviewProductAction(id, status === "approved" ? "live" : (status as "live" | "rejected"), note);
    if (r.error) setErr(r.error);
  });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => run(kind === "seller" ? "approved" : "live")} className={buttonClass("primary", "sm")}>
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Check size={15} aria-hidden />} {approveLabel}
        </button>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Reason if asking for changes"
          aria-label="Reason" className="h-9 min-w-[12rem] flex-1 rounded-full border border-line px-3 text-sm outline-none focus:border-plum" />
        <button type="button" disabled={busy} onClick={() => run("rejected")} className={buttonClass("outline", "sm")}><X size={15} aria-hidden /> Ask for changes</button>
      </div>
      {err && <p className="text-sm text-pink">{err}</p>}
    </div>
  );
}

export function DocLink({ path, label }: { path: string; label: string }) {
  const [busy, start] = useTransition();
  return (
    <button type="button" disabled={busy} className="inline-flex items-center gap-1 text-sm font-semibold text-plum underline-offset-2 hover:underline"
      onClick={() => start(async () => { const r = await documentLinkAction(path); if (r.url) window.open(r.url, "_blank", "noopener"); })}>
      {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <ExternalLink size={14} aria-hidden />} {label}
    </button>
  );
}

export function FeatureToggle({ id, featured }: { id: string; featured: boolean }) {
  const [busy, start] = useTransition();
  return (
    <button type="button" disabled={busy} onClick={() => start(async () => { await setFeaturedAction(id, !featured); })}
      aria-pressed={featured} aria-label={featured ? "Remove from featured" : "Feature on homepage"}
      className={`grid h-9 w-9 place-items-center rounded-full ${featured ? "bg-gold text-plum" : "text-muted hover:bg-plum/5"}`}>
      <Star size={16} className={featured ? "fill-plum" : ""} />
    </button>
  );
}
