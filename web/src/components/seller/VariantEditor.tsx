"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { VariantInput } from "@/lib/product-payload";
import { buttonClass } from "@/components/ui/primitives";

const PRESETS: Record<"product" | "food", { label: string; sizes: string[] }[]> = {
  product: [
    { label: "Clothes XS–XXL", sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
    { label: "Free size", sizes: ["Free size"] },
    { label: "Bangles 2.2–2.10", sizes: ["2.2", "2.4", "2.6", "2.8", "2.10"] },
    { label: "Ring 6–12", sizes: ["6", "7", "8", "9", "10", "11", "12"] },
  ],
  food: [
    { label: "250 g / 500 g / 1 kg", sizes: ["250 g", "500 g", "1 kg"] },
    { label: "6 / 12 / 24 pieces", sizes: ["6 pcs", "12 pcs", "24 pcs"] },
  ],
};

const blank = (): VariantInput => ({ size: "", color: "", price: "", stock: "" });
const cell = "h-10 w-full rounded-lg border border-line bg-white px-2.5 text-sm outline-none focus:border-plum";

/** Sizes / colours with their own stock (and price, if different). Sent with the form as JSON. */
export function VariantEditor({ mode, initial, error }: { mode: "product" | "food"; initial: VariantInput[]; error?: string }) {
  const [rows, setRows] = useState<VariantInput[]>(initial);
  const set = (i: number, k: keyof VariantInput, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const addSizes = (sizes: string[]) => {
    const have = new Set(rows.map((r) => r.size.toLowerCase()));
    setRows([...rows.filter((r) => r.size || r.color), ...sizes.filter((s) => !have.has(s.toLowerCase())).map((size) => ({ ...blank(), size }))]);
  };
  const filled = rows.filter((r) => r.size.trim() || r.color.trim());
  const total = filled.reduce((s, r) => s + (Number(r.stock) || 0), 0);

  return (
    <fieldset className="space-y-3 rounded-2xl border border-line p-5">
      <legend className="px-1 text-sm font-semibold text-ink">{mode === "food" ? "Pack sizes" : "Sizes & colours"} <span className="font-normal text-muted">(optional)</span></legend>
      <p className="text-xs text-muted">
        Add one row per option the customer can choose — e.g. size M in red. Each row has its own stock;
        give a price only if it differs from the selling price above.
      </p>
      <div className="flex flex-wrap gap-2">
        {PRESETS[mode].map((p) => (
          <button key={p.label} type="button" onClick={() => addSizes(p.sizes)} className="rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-plum hover:bg-plum/10">
            + {p.label}
          </button>
        ))}
      </div>

      {rows.length > 0 && (
        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_1fr_110px_90px_40px] gap-2 text-xs font-semibold text-muted sm:grid">
            <span>{mode === "food" ? "Pack" : "Size"}</span><span>{mode === "food" ? "Flavour" : "Colour"}</span><span>Price ₹ (optional)</span><span>Stock</span><span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-cream/40 p-2 sm:grid-cols-[1fr_1fr_110px_90px_40px] sm:bg-transparent sm:p-0">
              <input aria-label="Size" placeholder={mode === "food" ? "500 g" : "M"} maxLength={30} className={cell} value={r.size} onChange={(e) => set(i, "size", e.target.value)} />
              <input aria-label="Colour" placeholder={mode === "food" ? "Plain" : "Red"} maxLength={30} className={cell} value={r.color} onChange={(e) => set(i, "color", e.target.value)} />
              <input aria-label="Price in rupees" type="number" min={1} placeholder="Same" className={cell} value={r.price} onChange={(e) => set(i, "price", e.target.value)} />
              <input aria-label="Stock" type="number" min={0} placeholder="0" className={cell} value={r.stock} onChange={(e) => set(i, "stock", e.target.value)} />
              <button type="button" aria-label="Remove this option" onClick={() => setRows(rows.filter((_, j) => j !== i))}
                className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-pink/10 hover:text-pink"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      )}
      <button type="button" onClick={() => setRows([...rows, blank()])} className={buttonClass("outline", "sm")}><Plus size={15} /> Add an option</button>
      {filled.length > 0 && <p className="text-xs font-semibold text-plum">Total stock: {total} — this replaces the stock box above.</p>}
      {error && <p className="text-sm text-pink">{error}</p>}
      <input type="hidden" name="variants" value={JSON.stringify(filled)} />
    </fieldset>
  );
}
