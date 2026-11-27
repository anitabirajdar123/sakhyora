"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ImageOff, Loader2, Trash2 } from "lucide-react";
import { cartSetAction } from "@/app/cart/actions";
import { QtyStepper } from "@/components/cart/AddToCart";
import { rupees } from "@/lib/catalog";

export interface Line { key: string; productId: string; variantId: number | null; option: string | null; title: string; image: string | null; price: number; qty: number; stock: number; available: boolean }

export function CartLine({ line }: { line: Line }) {
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const set = (q: number) => start(async () => { setErr(null); const r = await cartSetAction(line.productId, line.variantId, q, false); if (!r.ok) setErr(r.error ?? "Could not update."); });

  return (
    <li className={`flex gap-4 py-4 ${busy ? "opacity-60" : ""}`}>
      <Link href={`/product/${line.productId}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-cream">
        {line.image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={line.image} alt="" className="h-full w-full object-cover" />
          : <div className="grid h-full place-items-center text-muted"><ImageOff size={20} aria-hidden /></div>}
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/product/${line.productId}`} className="line-clamp-2 font-semibold text-ink hover:text-plum">{line.title}</Link>
        {line.option && <p className="text-sm font-medium text-ink/80">{line.option}</p>}
        <p className="text-sm text-muted">{rupees(line.price)} each</p>
        {!line.available && <p className="text-sm font-semibold text-pink">This item or option is no longer available — please remove it.</p>}
        {line.available && line.qty > line.stock && <p className="text-sm font-semibold text-pink">Only {line.stock} left — reduce the quantity.</p>}
        {err && <p className="text-sm text-pink">{err}</p>}
        <div className="mt-2 flex items-center gap-3">
          {line.available && <QtyStepper value={line.qty} max={Math.min(line.stock, 20)} onChange={set} disabled={busy} />}
          <button type="button" onClick={() => set(0)} disabled={busy} className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-pink">
            {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Trash2 size={15} aria-hidden />} Remove
          </button>
        </div>
      </div>
      <p className="font-bold text-plum">{rupees(line.price * line.qty)}</p>
    </li>
  );
}
