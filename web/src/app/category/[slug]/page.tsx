import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Store } from "lucide-react";
import { CATEGORIES, MODE_LABEL, categoryBySlug } from "@/lib/categories";
import { ButtonLink } from "@/components/ui/primitives";
import { searchCatalog } from "@/lib/catalog-server";
import { CatalogGrid } from "@/components/cards/CatalogCard";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = categoryBySlug((await params).slug);
  return c ? { title: c.name, description: c.blurb } : {};
}

/** Category landing page: header, sub-categories and the live products in this category. */
export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = categoryBySlug((await params).slug);
  if (!c) notFound();
  const Icon = c.icon;
  const { items, total } = await searchCatalog({ category: c.slug, limit: 24 });
  return (
    <>
      <section className={`bg-gradient-to-br ${c.tint}`}>
        <div className="container-page py-12">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1 text-xs text-muted">
            <Link href="/" className="hover:text-plum">Home</Link><ChevronRight size={13} aria-hidden />
            <Link href="/shop" className="hover:text-plum">Shop</Link><ChevronRight size={13} aria-hidden />
            <span className="text-plum">{c.shortName}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-5">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white shadow-[var(--shadow-card)]"><Icon size={30} className="text-plum" aria-hidden /></span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">{MODE_LABEL[c.mode]}</p>
              <h1 className="text-4xl font-semibold text-plum">{c.name}</h1>
              <p className="mt-1 text-muted">{c.blurb}</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            {c.subcategories.map((s) => (
              <span key={s} className="rounded-full border border-plum/15 bg-white/80 px-4 py-1.5 text-sm text-ink">{s}</span>
            ))}
          </div>
        </div>
      </section>
      <section className="container-page py-12">
        {items.length ? (
          <>
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-muted">{total} {total === 1 ? "item" : "items"}</p>
              {total > items.length && <Link href={`/shop?category=${c.slug}`} className="text-sm font-semibold text-plum hover:text-pink">See all in the shop</Link>}
            </div>
            <CatalogGrid items={items} />
          </>
        ) : (
          <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-line bg-white p-10 text-center">
            <Store size={34} className="mx-auto text-gold" aria-hidden />
            <h2 className="mt-4 text-2xl font-semibold text-plum">Listings open soon</h2>
            <p className="mt-2 text-sm text-muted">Sellers&apos; {c.shortName.toLowerCase()} will appear here as soon as their shops are approved. Are you a maker in this category?</p>
            <ButtonLink href="/seller/register" className="mt-6">Become a Seller</ButtonLink>
          </div>
        )}
      </section>
    </>
  );
}
