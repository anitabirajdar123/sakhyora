import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Banknote, CalendarDays, ChevronRight, Clock, Leaf, MapPin, Package, RefreshCw, ShieldCheck, Truck, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";
import { categoryBySlug } from "@/lib/categories";
import { productImageUrl, rupees, type Product, type Seller, type Variant } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { getMe } from "@/lib/session";
import { Gallery } from "@/components/cards/Gallery";
import { BuyBox } from "@/components/cart/AddToCart";
import { Badge } from "@/components/ui/primitives";
import { ProductReviews } from "@/components/cards/Reviews";

type Loaded = { product: Product; images: string[]; variants: Variant[]; seller: Pick<Seller, "shop_name" | "slug" | "city" | "tagline" | "fssai_no" | "status"> | null };

async function load(id: string): Promise<Loaded | null> {
  if (!isConfigured || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const supabase = await createClient();
  const { data: product } = await supabase.from("products").select("*").eq("id", id).maybeSingle();   // RLS: live, own or admin
  if (!product) return null;
  const [{ data: imgs }, { data: seller }, { data: variants }] = await Promise.all([
    supabase.from("product_images").select("path").eq("product_id", id).order("sort"),
    supabase.from("sellers").select("shop_name, slug, city, tagline, fssai_no, status").eq("id", product.seller_id).maybeSingle(),
    supabase.from("product_variants").select("*").eq("product_id", id).eq("active", true).order("sort"),
  ]);
  return { product: product as Product, images: (imgs ?? []).map((i) => productImageUrl(i.path)!), seller, variants: (variants ?? []) as Variant[] };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = await load((await params).id);
  return d ? { title: d.product.title, description: d.product.description.slice(0, 155) } : { title: "Product" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const d = await load((await params).id);
  if (!d) notFound();
  const { product: p, images, seller, variants } = d;
  const c = categoryBySlug(p.category_slug)!;
  const [me, settings] = await Promise.all([getMe(), getSettings()]);
  const cartMode = c.mode === "product" || c.mode === "food";
  const own = me?.id === p.seller_id;
  const off = p.mrp_paise && p.mrp_paise > p.price_paise ? Math.round((1 - p.price_paise / p.mrp_paise) * 100) : 0;

  const facts: { icon: typeof Clock; label: string; value: string }[] = [];
  if (cartMode && p.ships_in_days) facts.push({ icon: Truck, label: "Ready to ship", value: `in ${p.ships_in_days} ${p.ships_in_days === 1 ? "day" : "days"}` });
  if (c.mode === "product" && p.material) facts.push({ icon: Package, label: "Material", value: p.material });
  if (c.mode === "food") {
    if (p.weight) facts.push({ icon: Package, label: "Pack size", value: p.weight });
    if (p.is_veg !== null) facts.push({ icon: Leaf, label: "Type", value: p.is_veg ? "Vegetarian" : "Non-vegetarian" });
    if (p.shelf_life_days) facts.push({ icon: Clock, label: "Best within", value: `${p.shelf_life_days} days` });
  }
  if (c.mode === "rental") {
    facts.push({ icon: CalendarDays, label: "Rental period", value: `${p.rent_days} days` });
    facts.push({ icon: Wallet, label: "Refundable deposit", value: rupees(p.deposit_paise ?? 0) });
    if (p.late_fee_paise) facts.push({ icon: Clock, label: "Late return", value: `${rupees(p.late_fee_paise)} per day` });
  }
  if (c.mode === "service") {
    facts.push({ icon: Clock, label: "Delivery", value: `${p.delivery_days} days` });
    facts.push({ icon: RefreshCw, label: "Revisions", value: String(p.revisions ?? 0) });
  }

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1 text-xs text-muted">
        <Link href="/" className="hover:text-plum">Home</Link><ChevronRight size={13} aria-hidden />
        <Link href={`/category/${c.slug}`} className="hover:text-plum">{c.shortName}</Link><ChevronRight size={13} aria-hidden />
        <span className="line-clamp-1 text-plum">{p.title}</span>
      </nav>
      {p.status !== "live" && (
        <p className="mb-6 rounded-xl border border-gold bg-gold-soft/50 px-4 py-3 text-sm text-[#6b5210]">
          Preview — this product is <b>{p.status}</b> and only you{own ? "" : " (as admin)"} can see it.
        </p>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <Gallery urls={images} title={p.title} tint={c.tint} placeholder={<c.icon size={90} strokeWidth={1} className="text-plum/50" aria-hidden />} />

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">{p.subcategory || c.name}</p>
          <h1 className="mt-1 text-4xl font-semibold leading-tight text-plum">{p.title}</h1>
          {seller && <p className="mt-2 flex items-center gap-1 text-sm text-muted"><MapPin size={14} aria-hidden /> by <Link href={`/sellers/${seller.slug}`} className="font-semibold text-plum hover:text-pink">{seller.shop_name}</Link> · {seller.city}</p>}

          {!cartMode && (
            <>
              <div className="mt-6 flex items-end gap-3">
                <p className="text-4xl font-bold text-plum">{rupees(p.price_paise)}</p>
                {c.mode === "rental" && <p className="pb-1 text-muted">for {p.rent_days} days</p>}
                {off > 0 && <><p className="pb-1 text-lg text-muted line-through">{rupees(p.mrp_paise!)}</p><Badge tone="pink">{off}% off</Badge></>}
              </div>
              <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>
            </>
          )}

          {facts.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-xl bg-cream/70 p-3">
                  <dt className="flex items-center gap-1.5 text-xs text-muted"><Icon size={14} aria-hidden /> {label}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-8">
            {own ? (
              <Link href={`/seller/products/${p.id}`} className="font-semibold text-plum underline">This is your product — edit it</Link>
            ) : cartMode ? (
              <BuyBox productId={p.id} price={p.price_paise} mrp={p.mrp_paise} stock={p.stock} variants={variants} food={c.mode === "food"} />
            ) : (
              <div className="rounded-2xl border border-dashed border-plum/30 bg-white p-5">
                <p className="font-semibold text-plum">{c.mode === "rental" ? "Online rental booking opens soon" : "Online service booking opens soon"}</p>
                <p className="mt-1 text-sm text-muted">
                  {c.mode === "rental" ? "Pick your dates, pay the rent and a refundable deposit — coming in the next update." : "Choose this package, share your brief and pay online — coming in the next update."}
                </p>
              </div>
            )}
          </div>

          {own && cartMode && variants.length > 0 && (
            <p className="mt-4 text-sm text-muted">Options: {variants.map((v) => [v.size, v.color].filter(Boolean).join(" / ") + ` (${v.stock})`).join(", ")}</p>
          )}

          {cartMode && (
            <section aria-label="Delivery" className="mt-8 space-y-3 rounded-2xl border border-line bg-white p-5 text-sm">
              <p className="flex items-start gap-2"><Truck size={18} className="mt-0.5 shrink-0 text-plum" aria-hidden />
                <span><b className="text-ink">Delivery {settings.delivery_fee_paise ? rupees(settings.delivery_fee_paise) : "free"}</b>
                  {settings.delivery_fee_paise > 0 && <> · free on orders above {rupees(settings.free_delivery_over_paise)} from this shop</>}
                  <br /><span className="text-muted">{p.ships_in_days ? `Packed and sent within ${p.ships_in_days} ${p.ships_in_days === 1 ? "day" : "days"}` : "Packed and sent by the seller"}{seller ? ` from ${seller.city}` : ""}. You add your delivery address at checkout.</span></span>
              </p>
              {settings.cod_enabled && <p className="flex items-center gap-2"><Banknote size={18} className="shrink-0 text-plum" aria-hidden /> Cash on delivery available</p>}
            </section>
          )}

          <ul className="mt-8 space-y-2 text-sm text-ink/80">
            <li className="flex items-center gap-2"><BadgeCheck size={17} className="text-gold" aria-hidden /> Verified woman-run business</li>
            <li className="flex items-center gap-2"><ShieldCheck size={17} className="text-gold" aria-hidden /> Secure payment · <Link href="/refund-policy" className="underline">Refund policy</Link></li>
            {c.mode === "food" && seller?.fssai_no && <li className="flex items-center gap-2"><Leaf size={17} className="text-gold" aria-hidden /> FSSAI reg. no. {seller.fssai_no}</li>}
          </ul>

          <section className="mt-10 border-t border-line pt-8">
            <h2 className="text-2xl font-semibold text-plum">About this {c.mode === "service" ? "service" : "item"}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/85">{p.description}</p>
          </section>

          <section className="mt-8">
            <h2 className="text-2xl font-semibold text-plum">Product details</h2>
            <dl className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white text-sm">
              {([
                ["Category", c.name],
                ["Type", p.subcategory],
                ["Material", p.material],
                ["Pack size", p.weight],
                [c.mode === "food" ? "Pack sizes" : "Sizes", [...new Set(variants.map((v) => v.size).filter(Boolean))].join(", ") || null],
                [c.mode === "food" ? "Flavours" : "Colours", [...new Set(variants.map((v) => v.color).filter(Boolean))].join(", ") || null],
                ["Care", p.care],
                ["Sold by", seller ? `${seller.shop_name}, ${seller.city}` : null],
              ] as [string, string | null][]).filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[130px_1fr] gap-3 px-4 py-3"><dt className="text-muted">{k}</dt><dd className="text-ink">{v}</dd></div>
              ))}
            </dl>
          </section>
          <ProductReviews productId={p.id} />
        </div>
      </div>
    </div>
  );
}
