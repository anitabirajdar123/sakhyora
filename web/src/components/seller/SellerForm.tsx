"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { sellerApplyAction } from "@/app/seller/actions";
import { CATEGORIES } from "@/lib/categories";
import { Field, FormAlert, SubmitButton, TextArea } from "@/components/ui/form";
import type { FormState } from "@/lib/validation";
import type { Seller } from "@/lib/catalog";

const toSlug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export function SellerForm({ existing, defaults }: { existing?: Seller | null; defaults?: { full_name?: string; phone?: string | null } }) {
  const [s, act] = useActionState(sellerApplyAction, {} as FormState);
  const v = s.values;
  const pick = (k: keyof Seller, fallback = "") => (v?.[k as string] ?? (existing?.[k] as string | null) ?? fallback) || "";

  const [name, setName] = useState(pick("shop_name"));
  const [slug, setSlug] = useState(pick("slug"));
  const [slugTouched, setSlugTouched] = useState(!!existing);
  const [cats, setCats] = useState<string[]>(v?.categories ? v.categories.split(",").filter(Boolean) : existing?.categories ?? []);
  const food = cats.includes("homemade-food");

  return (
    <form action={act} className="space-y-8" noValidate>
      <FormAlert ok={s.ok} message={s.message} />

      <fieldset className="space-y-5">
        <legend className="mb-4 font-display text-xl font-semibold text-plum">1. Your shop</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Shop name" name="shop_name" value={name} required maxLength={60} error={s.errors?.shop_name}
            onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(toSlug(e.target.value)); }} placeholder="e.g. Aai's Kitchen" />
          <Field label="Shop web address" name="slug" value={slug} required maxLength={60} error={s.errors?.slug}
            onChange={(e) => { setSlugTouched(true); setSlug(toSlug(e.target.value)); }}
            hint={<>sakhyora.com/sellers/<b>{slug || "your-shop"}</b></>} />
        </div>
        <Field label="Tagline (optional)" name="tagline" defaultValue={pick("tagline")} maxLength={120} error={s.errors?.tagline} placeholder="Traditional Maharashtrian snacks, made fresh every morning" />
        <TextArea label="Your story" name="story" defaultValue={pick("story")} maxLength={1500} error={s.errors?.story}
          placeholder="How you started, what you make, what makes it special. Customers love this." />
      </fieldset>

      <fieldset>
        <legend className="mb-4 font-display text-xl font-semibold text-plum">2. What will you sell?</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const Icon = c.icon; const on = cats.includes(c.slug);
            return (
              <label key={c.slug} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${on ? "border-plum bg-plum/5" : "border-line bg-white hover:border-plum/40"}`}>
                <input type="checkbox" name="categories" value={c.slug} checked={on} className="mt-1 h-4 w-4 accent-[#5A0B4F]"
                  onChange={(e) => setCats(e.target.checked ? [...cats, c.slug] : cats.filter((x) => x !== c.slug))} />
                <span><span className="flex items-center gap-2 font-semibold text-ink"><Icon size={16} className="text-plum" aria-hidden /> {c.shortName}</span>
                  <span className="text-xs text-muted">{c.subcategories.slice(0, 3).join(", ")}</span></span>
              </label>
            );
          })}
        </div>
        {s.errors?.categories && <p className="mt-2 text-sm text-pink">{s.errors.categories}</p>}
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-4 font-display text-xl font-semibold text-plum">3. Contact and location</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Mobile number" name="phone" type="tel" inputMode="numeric" maxLength={10} required defaultValue={pick("phone", defaults?.phone ?? "")} error={s.errors?.phone} hint="Customers do not see this; we use it for orders." />
          <Field label="WhatsApp (optional)" name="whatsapp" type="tel" inputMode="numeric" maxLength={10} defaultValue={pick("whatsapp")} error={s.errors?.whatsapp} />
          <Field label="City" name="city" required defaultValue={pick("city")} error={s.errors?.city} />
          <Field label="PIN code" name="pincode" inputMode="numeric" maxLength={6} required defaultValue={pick("pincode")} error={s.errors?.pincode} />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-4 font-display text-xl font-semibold text-plum">4. Registrations</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={food ? "FSSAI registration number (required for food)" : "FSSAI registration number (food sellers)"} name="fssai_no" inputMode="numeric" maxLength={14}
            defaultValue={pick("fssai_no")} error={s.errors?.fssai_no} hint={<>14 digits. Get one free at <a className="underline" href="https://foscos.fssai.gov.in" target="_blank" rel="noreferrer">foscos.fssai.gov.in</a>.</>} />
          <Field label="GSTIN (optional)" name="gstin" maxLength={15} defaultValue={pick("gstin")} error={s.errors?.gstin} hint="Only if you are GST-registered." />
        </div>
      </fieldset>

      <div>
        <label className="flex items-start gap-3 text-sm text-ink/85">
          <input type="checkbox" name="agree" defaultChecked={!!existing} className="mt-0.5 h-4 w-4 accent-[#5A0B4F]" />
          <span>I confirm these details are true, I will list only items I am allowed to sell, and I accept the <Link href="/terms" className="font-semibold text-plum underline-offset-2 hover:underline">seller terms</Link>.</span>
        </label>
        {s.errors?.agree && <p className="mt-1.5 text-sm text-pink">{s.errors.agree}</p>}
      </div>

      <div className="sm:w-72"><SubmitButton pending="Saving…">{existing ? "Save shop details" : "Submit application"}</SubmitButton></div>
    </form>
  );
}
