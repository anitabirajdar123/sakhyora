"use client";
import { useActionState, useState } from "react";
import { saveProductAction } from "@/app/seller/actions";
import { adminSaveProductAction } from "@/app/admin/actions";
import { VariantEditor } from "@/components/seller/VariantEditor";
import type { VariantInput } from "@/lib/product-payload";
import { CATEGORIES, categoryBySlug } from "@/lib/categories";
import { Field, FormAlert, SelectField, TextArea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/primitives";
import type { FormState } from "@/lib/validation";
import type { Product, Variant } from "@/lib/catalog";
import { useFormStatus } from "react-dom";

const r = (paise: number | null | undefined) => (paise == null ? "" : String(paise / 100));

function Buttons({ live, admin, isNew }: { live: boolean; admin: boolean; isNew: boolean }) {
  const { pending } = useFormStatus();
  if (admin) return (
    <div className="flex flex-wrap gap-3">
      <button type="submit" name="intent" value="publish" disabled={pending} className={buttonClass("primary", "lg")}>
        {pending ? "Saving…" : live ? "Save changes" : "Save & publish now"}
      </button>
      {!live && <button type="submit" name="intent" value="save" disabled={pending} className={buttonClass("outline", "lg")}>{isNew ? "Save as draft" : "Save without publishing"}</button>}
      <p className="w-full text-xs text-muted">Products added by an admin skip the review queue.</p>
    </div>
  );
  return (
    <div className="flex flex-wrap gap-3">
      <button type="submit" name="intent" value="submit" disabled={pending} className={buttonClass("primary", "lg")}>
        {pending ? "Saving…" : "Save & send for review"}
      </button>
      <button type="submit" name="intent" value="draft" disabled={pending} className={buttonClass("outline", "lg")}>Save as draft</button>
      {live && <p className="w-full text-xs text-muted">Changing a live product sends it for a quick review again.</p>}
    </div>
  );
}

export function ProductForm({ product, allowed, variants = [], shops }: {
  product?: Product | null; allowed: string[]; variants?: Variant[];
  /** Admin mode: the approved shops to choose from (only when adding). */
  shops?: { id: string; shop_name: string }[];
}) {
  const admin = shops !== undefined;
  const [s, act] = useActionState((admin ? adminSaveProductAction : saveProductAction).bind(null, product?.id ?? null), {} as FormState);
  const v = s.values;
  const [cat, setCat] = useState(v?.category_slug ?? product?.category_slug ?? allowed[0] ?? "");
  const c = categoryBySlug(cat);
  const mode = c?.mode;
  const val = (k: string, fallback: string | number | null | undefined) => v?.[k] ?? (fallback == null ? "" : String(fallback));
  const options = CATEGORIES.filter((x) => admin || allowed.includes(x.slug)).map((x) => ({ value: x.slug, label: x.name }));
  const initialVariants: VariantInput[] = (() => {
    try { if (v?.variants) return JSON.parse(v.variants) as VariantInput[]; } catch { /* fall through */ }
    return variants.filter((x) => x.active).sort((a, b) => a.sort - b.sort)
      .map((x) => ({ size: x.size, color: x.color, price: x.price_paise == null ? "" : String(x.price_paise / 100), stock: String(x.stock) }));
  })();

  return (
    <form action={act} className="space-y-6" noValidate>
      <FormAlert ok={s.ok} message={s.message} />
      {admin && !product && (
        <SelectField label="Shop (seller)" name="seller_id" options={shops!.map((x) => ({ value: x.id, label: x.shop_name }))}
          defaultValue={v?.seller_id ?? ""} error={s.errors?.seller_id} />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Category" name="category_slug" options={options} value={cat} onChange={(e) => setCat(e.target.value)} error={s.errors?.category_slug} />
        <div>
          <label htmlFor="f-subcategory" className="mb-1.5 block text-sm font-semibold text-ink">Type</label>
          <select id="f-subcategory" name="subcategory" defaultValue={val("subcategory", product?.subcategory)} key={cat}
            className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] outline-none focus:border-plum focus:ring-2 focus:ring-plum/15">
            <option value="">Choose…</option>
            {c?.subcategories.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
      </div>
      <Field label="Title" name="title" maxLength={100} defaultValue={val("title", product?.title)} error={s.errors?.title}
        placeholder={mode === "rental" ? "Maroon bridal lehenga with dupatta" : mode === "service" ? "10 festive Instagram posts" : "Kundan jhumka earrings"} />
      <TextArea label="Description" name="description" maxLength={3000} defaultValue={val("description", product?.description)} error={s.errors?.description}
        placeholder="Material, size, what is included, care instructions…" />

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label={mode === "rental" ? `Rent (₹ for ${val("rent_days", product?.rent_days) || "the rental period"} days)` : mode === "service" ? "Package price (₹)" : "Selling price (₹)"}
          name="price" type="number" min={1} step="1" inputMode="decimal" defaultValue={val("price", r(product?.price_paise))} error={s.errors?.price} />
        <Field label="MRP (₹, optional)" name="mrp" type="number" min={0} step="1" defaultValue={val("mrp", r(product?.mrp_paise))} error={s.errors?.mrp} hint="Shown struck through if higher." />
        <Field label={mode === "rental" ? "Pieces available" : mode === "service" ? "Orders you can take at once" : "Stock"} name="stock" type="number" min={0} step="1"
          defaultValue={val("stock", product?.stock ?? 1)} error={s.errors?.stock} />
      </div>

      {(mode === "product" || mode === "food") && (
        <div className="grid gap-5 sm:grid-cols-3">
          {mode === "product" && <Field label="Material (optional)" name="material" maxLength={80} defaultValue={val("material", product?.material)} placeholder="Brass with gold plating" />}
          {mode === "product" && <Field label="Care (optional)" name="care" maxLength={300} defaultValue={val("care", product?.care)} placeholder="Keep away from water and perfume" />}
          <Field label="Ready to ship in (days)" name="ships_in_days" type="number" min={1} max={15} defaultValue={val("ships_in_days", product?.ships_in_days)}
            error={s.errors?.ships_in_days} hint="Optional · shown to customers" />
        </div>
      )}
      {(mode === "product" || mode === "food") && <VariantEditor mode={mode} initial={initialVariants} error={s.errors?.variants} />}

      {mode === "food" && (
        <fieldset className="grid gap-5 rounded-2xl bg-cream/60 p-5 sm:grid-cols-3">
          <legend className="sr-only">Food details</legend>
          <Field label="Pack size" name="weight" maxLength={40} defaultValue={val("weight", product?.weight)} placeholder="500 g / 12 pieces" />
          <SelectField label="Veg / non-veg" name="is_veg" options={[{ value: "veg", label: "Vegetarian" }, { value: "nonveg", label: "Non-vegetarian" }]}
            defaultValue={val("is_veg", product?.is_veg == null ? "" : product.is_veg ? "veg" : "nonveg")} error={s.errors?.is_veg} />
          <Field label="Best within (days)" name="shelf_life_days" type="number" min={1} max={365} defaultValue={val("shelf_life_days", product?.shelf_life_days)} error={s.errors?.shelf_life_days} />
        </fieldset>
      )}
      {mode === "rental" && (
        <fieldset className="grid gap-5 rounded-2xl bg-pink-soft/50 p-5 sm:grid-cols-3">
          <legend className="sr-only">Rental details</legend>
          <Field label="Rental period (days)" name="rent_days" type="number" min={1} max={30} defaultValue={val("rent_days", product?.rent_days ?? 3)} error={s.errors?.rent_days} />
          <Field label="Refundable deposit (₹)" name="deposit" type="number" min={0} defaultValue={val("deposit", r(product?.deposit_paise))} error={s.errors?.deposit} />
          <Field label="Late fee per day (₹)" name="late_fee" type="number" min={0} defaultValue={val("late_fee", r(product?.late_fee_paise))} error={s.errors?.late_fee} />
          <p className="text-xs text-muted sm:col-span-3">Customers book dates and pay online once rental booking opens (Phase 7). Your availability calendar comes with it.</p>
        </fieldset>
      )}
      {mode === "service" && (
        <fieldset className="grid gap-5 rounded-2xl bg-[#f3e8f7]/60 p-5 sm:grid-cols-2">
          <legend className="sr-only">Service details</legend>
          <Field label="Delivery time (days)" name="delivery_days" type="number" min={1} max={60} defaultValue={val("delivery_days", product?.delivery_days)} error={s.errors?.delivery_days} />
          <Field label="Revisions included" name="revisions" type="number" min={0} max={10} defaultValue={val("revisions", product?.revisions ?? 1)} error={s.errors?.revisions} />
        </fieldset>
      )}

      <Buttons live={product?.status === "live"} admin={admin} isNew={!product} />
    </form>
  );
}
