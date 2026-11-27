"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, Loader2, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { cartSetAction } from "@/app/cart/actions";
import { buttonClass, Badge } from "@/components/ui/primitives";
import { rupees, type Variant } from "@/lib/catalog";

export function QtyStepper({ value, max, onChange, disabled }: { value: number; max: number; onChange: (n: number) => void; disabled?: boolean }) {
  return (
    <div className="inline-flex h-11 items-center rounded-full border border-line bg-white">
      <button type="button" aria-label="Fewer" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className="grid h-11 w-11 place-items-center text-plum disabled:opacity-40"><Minus size={16} /></button>
      <span className="w-8 text-center font-semibold" aria-live="polite">{value}</span>
      <button type="button" aria-label="More" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className="grid h-11 w-11 place-items-center text-plum disabled:opacity-40"><Plus size={16} /></button>
    </div>
  );
}

function Chips({ label, values, selected, onPick, isAvailable }: {
  label: string; values: string[]; selected: string; onPick: (v: string) => void; isAvailable: (v: string) => boolean;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-ink">{label}{selected && <span className="font-normal text-muted">: {selected}</span>}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {values.map((v) => {
          const ok = isAvailable(v), on = selected === v;
          return (
            <button key={v} type="button" role="radio" aria-checked={on} disabled={!ok} onClick={() => onPick(on ? "" : v)}
              className={`min-w-12 rounded-xl border px-3.5 py-2 text-sm font-semibold transition
                ${on ? "border-plum bg-plum text-cream" : "border-line bg-white text-ink hover:border-plum"}
                ${ok ? "" : "cursor-not-allowed text-muted line-through opacity-50"}`}>
              {v}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Price, size / colour choice, quantity, Add to cart and Buy now — for products and food. */
export function BuyBox({ productId, price, mrp, stock, variants, food }: {
  productId: string; price: number; mrp: number | null; stock: number; variants: Variant[]; food: boolean;
}) {
  const router = useRouter();
  const live = useMemo(() => variants.filter((v) => v.active).sort((a, b) => a.sort - b.sort), [variants]);
  const sizes = [...new Set(live.map((v) => v.size).filter(Boolean))];
  const colors = [...new Set(live.map((v) => v.color).filter(Boolean))];
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : "");
  const [color, setColor] = useState(colors.length === 1 ? colors[0] : "");
  const [qty, setQty] = useState(1);
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const hasOptions = live.length > 0;
  const chosen = hasOptions
    ? live.find((v) => v.size === (sizes.length ? size : "") && v.color === (colors.length ? color : "")) ?? null
    : null;
  const needChoice = hasOptions && !chosen;
  const unitPrice = chosen?.price_paise ?? price;
  const left = hasOptions ? (chosen?.stock ?? 0) : stock;
  const max = Math.max(1, Math.min(left, 20));
  const off = mrp && mrp > unitPrice ? Math.round((1 - unitPrice / mrp) * 100) : 0;
  const prices = live.map((v) => v.price_paise ?? price);
  const from = hasOptions && !chosen && Math.min(...prices) !== Math.max(...prices) ? Math.min(...prices) : null;

  // An option is selectable if some in-stock variant matches it together with the other current choice.
  const sizeOk = (s: string) => live.some((v) => v.size === s && v.stock > 0 && (!color || !colors.length || v.color === color));
  const colorOk = (c: string) => live.some((v) => v.color === c && v.stock > 0 && (!size || !sizes.length || v.size === size));

  const go = (buyNow: boolean) => start(async () => {
    setMsg(null);
    if (needChoice) { setMsg({ ok: false, t: `Please choose a ${sizes.length && !size ? (food ? "pack size" : "size") : (food ? "flavour" : "colour")} first.` }); return; }
    const r = await cartSetAction(productId, chosen?.id ?? null, Math.min(qty, max), true);
    if (r.needLogin) { router.push(`/login?next=${encodeURIComponent(location.pathname)}`); return; }
    if (!r.ok) { setMsg({ ok: false, t: r.error ?? "Could not add to cart." }); return; }
    if (buyNow) router.push("/checkout");
    else { setMsg({ ok: true, t: "Added to your cart." }); router.refresh(); }
  });

  const allOut = hasOptions ? live.every((v) => v.stock === 0) : stock === 0;
  const soldOutChoice = !needChoice && left === 0;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-end gap-3">
          <p className="text-4xl font-bold text-plum">{from !== null ? <><span className="text-base font-semibold text-muted">from </span>{rupees(from)}</> : rupees(unitPrice)}</p>
          {off > 0 && from === null && <><p className="pb-1 text-lg text-muted line-through">{rupees(mrp!)}</p><Badge tone="pink">{off}% off</Badge></>}
        </div>
        <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>
      </div>

      {sizes.length > 0 && <Chips label={food ? "Pack size" : "Size"} values={sizes} selected={size} onPick={(v) => { setSize(v); setQty(1); setMsg(null); }} isAvailable={sizeOk} />}
      {colors.length > 0 && <Chips label={food ? "Flavour" : "Colour"} values={colors} selected={color} onPick={(v) => { setColor(v); setQty(1); setMsg(null); }} isAvailable={colorOk} />}

      {allOut ? (
        <p className="rounded-xl bg-cream px-4 py-3 text-sm font-semibold text-muted">Out of stock right now</p>
      ) : (
        <div className="space-y-3">
          {soldOutChoice
            ? <p className="text-sm font-semibold text-pink">This option is out of stock — choose another.</p>
            : !needChoice && left <= 5 && <p className="text-sm font-semibold text-pink">Hurry — only {left} left</p>}
          <div>
            <p className="mb-1 text-xs font-semibold text-muted">Quantity</p>
            <QtyStepper value={Math.min(qty, max)} max={max} onChange={setQty} disabled={busy || soldOutChoice} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => go(false)} disabled={busy || soldOutChoice} className={buttonClass("outline", "lg", "w-full")}>
              {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ShoppingBag size={18} aria-hidden />} Add to cart
            </button>
            <button type="button" onClick={() => go(true)} disabled={busy || soldOutChoice} className={buttonClass("primary", "lg", "w-full")}>
              <Zap size={18} aria-hidden /> Buy now
            </button>
          </div>
        </div>
      )}
      {msg && (
        <p role="status" className={`flex items-center gap-2 text-sm ${msg.ok ? "text-[#1e6b3a]" : "text-pink"}`}>
          {msg.ok && <CheckCircle2 size={16} aria-hidden />} {msg.t} {msg.ok && <Link href="/cart" className="font-semibold underline">View cart</Link>}
        </p>
      )}
    </div>
  );
}
