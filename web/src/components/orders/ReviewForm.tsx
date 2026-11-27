"use client";
import { useState, useTransition } from "react";
import { Loader2, Star } from "lucide-react";
import { submitReviewAction } from "@/app/orders/actions";
import { buttonClass } from "@/components/ui/primitives";

export function ReviewForm({ itemId, existing }: { itemId: number; existing?: { rating: number; body: string | null } }) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(existing?.body ?? "");
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-plum hover:text-pink">
        {existing ? `Your rating: ${"★".repeat(existing.rating)} · Edit review` : "★ Rate this item"}
      </button>
    );
  }
  return (
    <form className="space-y-2 rounded-xl bg-cream/60 p-3" onSubmit={(e) => { e.preventDefault(); start(async () => {
      const r = await submitReviewAction(itemId, rating, body);
      setMsg(r.error ? { ok: false, t: r.error } : { ok: true, t: "Thank you for your review!" });
      if (!r.error) setTimeout(() => setOpen(false), 1200);
    }); }}>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => setRating(n)}>
            <Star size={24} className={(hover || rating) >= n ? "fill-gold text-gold" : "text-line"} />
          </button>
        ))}
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={2} placeholder="What did you like? (optional)"
        className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-plum" />
      <div className="flex items-center gap-2">
        <button disabled={busy || rating === 0} className={buttonClass("primary", "sm")}>{busy && <Loader2 size={14} className="animate-spin" />} Submit</button>
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost", "sm")}>Cancel</button>
        {msg && <span className={`text-sm ${msg.ok ? "text-[#1e6b3a]" : "text-pink"}`}>{msg.t}</span>}
      </div>
    </form>
  );
}
