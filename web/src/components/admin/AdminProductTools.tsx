"use client";
import { useState, useTransition } from "react";
import { Check, EyeOff, Loader2, Trash2, X } from "lucide-react";
import { adminRemoveImageAction, adminUpdateProductAction, reviewProductAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/primitives";
import { productImageUrl } from "@/lib/catalog";

/** Publish / hide / ask for changes — one row of buttons. */
export function ProductStatusButtons({ id, status }: { id: string; status: string }) {
  const [busy, start] = useTransition();
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = (s: "live" | "hidden" | "rejected") => start(async () => { setErr(null); const r = await reviewProductAction(id, s, note); if (r.error) setErr(r.error); else setAsking(false); });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {status !== "live" && <button type="button" disabled={busy} onClick={() => run("live")} className={buttonClass("primary", "sm")}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Publish</button>}
        {status === "live" && <button type="button" disabled={busy} onClick={() => run("hidden")} className={buttonClass("outline", "sm")}><EyeOff size={14} /> Hide</button>}
        {status !== "rejected" && !asking && <button type="button" onClick={() => setAsking(true)} className={buttonClass("ghost", "sm")}><X size={14} /> Ask for changes</button>}
      </div>
      {asking && (
        <div className="flex flex-wrap gap-2">
          <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="What should the seller change?" aria-label="Reason"
            className="h-9 min-w-[14rem] flex-1 rounded-full border border-line px-3 text-sm outline-none focus:border-plum" />
          <button type="button" disabled={busy || note.trim().length < 3} onClick={() => run("rejected")} className={buttonClass("accent", "sm")}>Send</button>
        </div>
      )}
      {err && <p className="text-sm text-pink">{err}</p>}
    </div>
  );
}

/** Quick edit of title, description, price, MRP (for a sale) and stock. */
export function ProductQuickEdit({ id, initial }: { id: string; initial: { title: string; description: string; price: number; mrp: number | null; stock: number } }) {
  const [f, setF] = useState({ ...initial, mrp: initial.mrp ?? ("" as number | "") });
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const input = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-plum";
  const off = f.mrp && Number(f.mrp) > f.price ? Math.round((1 - f.price / Number(f.mrp)) * 100) : 0;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); start(async () => {
      const r = await adminUpdateProductAction(id, { ...f, mrp: f.mrp === "" ? null : Number(f.mrp) });
      setMsg(r.error ? { ok: false, t: r.error } : { ok: true, t: "Saved." });
    }); }}>
      <label className="block"><span className="mb-1 block text-sm font-semibold">Title</span><input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={100} /></label>
      <label className="block"><span className="mb-1 block text-sm font-semibold">Description</span>
        <textarea rows={5} className={`${input} h-auto py-2`} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={3000} /></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label><span className="mb-1 block text-sm font-semibold">Price (₹)</span><input type="number" min={1} className={input} value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} /></label>
        <label><span className="mb-1 block text-sm font-semibold">MRP (₹) {off > 0 && <span className="text-pink">· {off}% off</span>}</span>
          <input type="number" min={0} className={input} value={f.mrp} placeholder="No sale" onChange={(e) => setF({ ...f, mrp: e.target.value === "" ? "" : Number(e.target.value) })} /></label>
        <label><span className="mb-1 block text-sm font-semibold">Stock</span><input type="number" min={0} className={input} value={f.stock} onChange={(e) => setF({ ...f, stock: Number(e.target.value) })} /></label>
      </div>
      <p className="text-xs text-muted">Tip: to run a sale, set MRP to the old price and lower the price — the product shows “% off”.</p>
      <div className="flex items-center gap-3">
        <button disabled={busy} className={buttonClass("primary", "md")}>{busy && <Loader2 size={15} className="animate-spin" />} Save changes</button>
        {msg && <span className={`text-sm ${msg.ok ? "text-[#1e6b3a]" : "text-pink"}`}>{msg.t}</span>}
      </div>
    </form>
  );
}

export function AdminImages({ productId, images }: { productId: string; images: { id: number; path: string }[] }) {
  const [busy, start] = useTransition();
  if (!images.length) return <p className="text-sm text-muted">No photos uploaded.</p>;
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {images.map((img) => (
        <figure key={img.id} className="relative aspect-square overflow-hidden rounded-xl border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={productImageUrl(img.path)!} alt="" className="h-full w-full object-cover" />
          <button type="button" disabled={busy} aria-label="Remove photo" onClick={() => { if (confirm("Remove this photo?")) start(async () => { await adminRemoveImageAction(img.id, productId); }); }}
            className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-pink shadow"><Trash2 size={15} /></button>
        </figure>
      ))}
    </div>
  );
}
