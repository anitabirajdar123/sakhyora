import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarDays, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";
import { categoryBySlug } from "@/lib/categories";
import type { CatalogItem, Seller } from "@/lib/catalog";
import { CatalogGrid } from "@/components/cards/CatalogCard";

type PublicSeller = Pick<Seller, "id" | "shop_name" | "slug" | "tagline" | "story" | "categories" | "city"> & { applied_at: string };

async function load(slug: string) {
  if (!isConfigured || !/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data: s } = await supabase.from("sellers").select("id, shop_name, slug, tagline, story, categories, city, applied_at")
    .eq("slug", slug).eq("status", "approved").maybeSingle();
  if (!s) return null;
  const { data: rows } = await supabase.from("products")
    .select("id, title, category_slug, subcategory, price_paise, mrp_paise, stock, rent_days, deposit_paise, delivery_days, is_veg, featured, product_images(path, sort)")
    .eq("seller_id", s.id).eq("status", "live").order("created_at", { ascending: false }).limit(60);
  const items: CatalogItem[] = (rows ?? []).map((r) => ({
    ...r, image: [...(r.product_images ?? [])].sort((a, b) => a.sort - b.sort)[0]?.path ?? null,
    shop_name: s.shop_name, shop_slug: s.slug, city: s.city, total: rows!.length,
  }) as unknown as CatalogItem);
  return { seller: s as PublicSeller, items };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await load((await params).slug);
  return d ? { title: d.seller.shop_name, description: d.seller.tagline ?? d.seller.story.slice(0, 155) } : { title: "Shop" };
}

export default async function SellerShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { seller: s, items } = d;
  const initials = s.shop_name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <>
      <section className="bg-cream">
        <div className="container-page flex flex-wrap items-center gap-6 py-12">
          <span className="grid h-24 w-24 place-items-center rounded-full bg-plum font-display text-3xl font-semibold text-cream ring-4 ring-gold/50">{initials}</span>
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 text-4xl font-semibold text-plum">{s.shop_name} <BadgeCheck className="text-gold" aria-label="Verified seller" /></h1>
            {s.tagline && <p className="mt-1 text-lg text-muted">{s.tagline}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted">
              <span className="flex items-center gap-1"><MapPin size={14} aria-hidden /> {s.city}</span>
              <span className="flex items-center gap-1"><CalendarDays size={14} aria-hidden /> Selling since {new Date(s.applied_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">{s.categories.map((c) => <span key={c} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-plum ring-1 ring-line">{categoryBySlug(c)?.shortName}</span>)}</div>
          </div>
        </div>
      </section>
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_2.4fr]">
        <aside className="card h-fit p-6">
          <h2 className="text-2xl font-semibold text-plum">Her story</h2>
          <div className="gold-rule mt-3" />
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink/85">{s.story}</p>
        </aside>
        <section>
          <h2 className="mb-6 text-2xl font-semibold text-plum">{items.length} {items.length === 1 ? "item" : "items"}</h2>
          {items.length ? <CatalogGrid items={items} /> : <p className="card p-8 text-center text-muted">New items are on the way.</p>}
        </section>
      </div>
    </>
  );
}
