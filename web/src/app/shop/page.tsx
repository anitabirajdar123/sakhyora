import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal, Store } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { PAGE_SIZE } from "@/lib/catalog";
import { searchCatalog } from "@/lib/catalog-server";
import { CatalogGrid } from "@/components/cards/CatalogCard";
import { ButtonLink, buttonClass } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Shop", description: "Search jewellery, homemade food, home décor, digital services and festive rentals from women-run businesses." };

type SP = { q?: string; category?: string; min?: string; max?: string; sort?: string; page?: string };
const num = (v?: string) => (v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : undefined);

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const category = CATEGORIES.some((c) => c.slug === sp.category) ? sp.category : undefined;
  const sort = ["new", "price_asc", "price_desc"].includes(sp.sort ?? "") ? sp.sort! : "new";
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const { items, total } = await searchCatalog({ q, category, min: num(sp.min), max: num(sp.max), sort, page });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) => {
    const u = new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `/shop?${u}`;
  };
  const filtered = !!(q || category || sp.min || sp.max);

  return (
    <div className="container-page py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">Marketplace</p>
          <h1 className="text-4xl font-semibold text-plum sm:text-5xl">{q ? <>Results for “{q}”</> : "Shop"}</h1>
          <p className="mt-2 text-sm text-muted">{total} {total === 1 ? "item" : "items"} from women-run home businesses</p>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <form action="/shop" className="h-fit space-y-6 rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-32" aria-label="Filters">
          <p className="flex items-center gap-2 font-semibold text-plum"><SlidersHorizontal size={17} aria-hidden /> Filters</p>
          <div>
            <label htmlFor="q" className="mb-1.5 block text-sm font-semibold">Search</label>
            <input id="q" name="q" defaultValue={q} placeholder="ladoo, jhumka, lehenga…" className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-plum" />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Category</legend>
            <div className="space-y-1.5 text-sm">
              <label className="flex items-center gap-2"><input type="radio" name="category" value="" defaultChecked={!category} className="accent-[#5A0B4F]" /> All</label>
              {CATEGORIES.map((c) => (
                <label key={c.slug} className="flex items-center gap-2"><input type="radio" name="category" value={c.slug} defaultChecked={category === c.slug} className="accent-[#5A0B4F]" /> {c.shortName}</label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Price (₹)</legend>
            <div className="flex items-center gap-2">
              <input name="min" inputMode="numeric" defaultValue={sp.min} placeholder="Min" aria-label="Minimum price" className="h-10 w-full rounded-lg border border-line px-2 text-sm outline-none focus:border-plum" />
              <span className="text-muted">–</span>
              <input name="max" inputMode="numeric" defaultValue={sp.max} placeholder="Max" aria-label="Maximum price" className="h-10 w-full rounded-lg border border-line px-2 text-sm outline-none focus:border-plum" />
            </div>
          </fieldset>
          <div>
            <label htmlFor="sort" className="mb-1.5 block text-sm font-semibold">Sort by</label>
            <select id="sort" name="sort" defaultValue={sort} className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-plum">
              <option value="new">Newest first</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button className={buttonClass("primary", "md", "flex-1")}>Apply</button>
            {filtered && <Link href="/shop" className={buttonClass("ghost", "md")}>Clear</Link>}
          </div>
        </form>

        <section aria-label="Products">
          {items.length ? (
            <>
              <CatalogGrid items={items} />
              {pages > 1 && (
                <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pages">
                  {page > 1 ? <Link href={link(page - 1)} className={buttonClass("outline", "sm")}><ChevronLeft size={16} aria-hidden /> Previous</Link> : <span />}
                  <span className="text-sm text-muted">Page {page} of {pages}</span>
                  {page < pages ? <Link href={link(page + 1)} className={buttonClass("outline", "sm")}>Next <ChevronRight size={16} aria-hidden /></Link> : <span />}
                </nav>
              )}
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-line bg-white p-12 text-center">
              {filtered ? <SearchX size={36} className="mx-auto text-gold" aria-hidden /> : <Store size={36} className="mx-auto text-gold" aria-hidden />}
              <h2 className="mt-4 text-2xl font-semibold text-plum">{filtered ? "Nothing matches yet" : "The first shops are opening soon"}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">{filtered ? "Try another word, a different category or a wider price range." : "Sellers are being verified. Are you a maker? Open your shop and be among the first."}</p>
              <div className="mt-6 flex justify-center gap-3">
                {filtered && <ButtonLink href="/shop" variant="outline">Clear filters</ButtonLink>}
                <ButtonLink href="/seller/register">Become a Seller</ButtonLink>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
