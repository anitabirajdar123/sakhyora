"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Minus, Plus, ShoppingBag } from "lucide-react";
import { cartSetAction } from "@/app/cart/actions";
import { buttonClass } from "@/components/ui/primitives";

export function QtyStepper({ value, max, onChange, disabled }: { value: number; max: number; onChange: (n: number) => void; disabled?: boolean }) {
  return (
    <div className="inline-flex h-11 items-center rounded-full border border-line bg-white">
      <button type="button" aria-label="Fewer" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className="grid h-11 w-11 place-items-center text-plum disabled:opacity-40"><Minus size={16} /></button>
      <span className="w-8 text-center font-semibold" aria-live="polite">{value}</span>
      <button type="button" aria-label="More" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className="grid h-11 w-11 place-items-center text-plum disabled:opacity-40"><Plus size={16} /></button>
    </div>
  );
}

export function AddToCart({ productId, stock }: { productId: string; stock: number }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const max = Math.min(stock, 20);

  if (stock === 0) return <p className="rounded-xl bg-cream px-4 py-3 text-sm font-semibold text-muted">Out of stock right now</p>;

  const add = () => start(async () => {
    setMsg(null);
    const r = await cartSetAction(productId, qty, true);
    if (r.needLogin) { router.push(`/login?next=${encodeURIComponent(location.pathname)}`); return; }
    setMsg(r.ok ? { ok: true, t: "Added to your cart." } : { ok: false, t: r.error ?? "Could not add to cart." });
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <QtyStepper value={qty} max={max} onChange={setQty} disabled={busy} />
        <button type="button" onClick={add} disabled={busy} className={buttonClass("primary", "lg", "flex-1 min-w-[12rem]")}>
          {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ShoppingBag size={18} aria-hidden />} Add to cart
        </button>
      </div>
      {msg && (
        <p role="status" className={`flex items-center gap-2 text-sm ${msg.ok ? "text-[#1e6b3a]" : "text-pink"}`}>
          {msg.ok && <CheckCircle2 size={16} aria-hidden />} {msg.t} {msg.ok && <Link href="/cart" className="font-semibold underline">View cart</Link>}
        </p>
      )}
    </div>
  );
}
