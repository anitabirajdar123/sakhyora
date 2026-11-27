import type { Metadata } from "next";
import Link from "next/link";
import { ImageOff, Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, categoryBySlug } from "@/lib/categories";
import { PRODUCT_STATUS_LABEL, productImageUrl, rupees, type Product } from "@/lib/catalog";
import { FeatureToggle } from "@/components/admin/ReviewControls";
import { ProductStatusButtons } from "@/components/admin/AdminProductTools";
import { buttonClass } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Admin · Products", robots: { index: false } };

const STATUSES = ["all", "pending", "live", "hidden", "rejected", "draft"] as const;

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string; category?: string; q?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("products").select("*, sellers(shop_name), product_images(path, sort)").order("updated_at", { ascending: false }).limit(100);
  if (sp.status && sp.status !== "all") query = query.eq("status", sp.status);
  if (sp.category) query = query.eq("category_slug", sp.category);
  if (sp.q) query = query.ilike("title", `%${sp.q.replace(/[%_]/g, "")}%`);
  const { data } = await query;
  const rows = (data ?? []) as (Product & { sellers: { shop_name: string } | null; product_images: { path: string; sort: number }[] })[];
  const current = sp.status ?? "all";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold text-plum">Products</h1>
        <Link href="/admin/products/new" className={buttonClass("primary", "md")}><Plus size={16} aria-hidden /> Add product</Link>
      </div>
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link key={s} href={s === "all" ? "/admin/products" : `/admin/products?status=${s}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${current === s ? "bg-plum text-cream" : "bg-white text-ink ring-1 ring-line hover:ring-plum"}`}>
            {s === "all" ? "All" : s === "pending" ? "Waiting for review" : PRODUCT_STATUS_LABEL[s]}
          </Link>
        ))}
      </div>
      <form className="flex flex-wrap gap-2" action="/admin/products">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q} placeholder="Search by title" className="h-11 min-w-[12rem] flex-1 rounded-full border border-line px-4 text-sm outline-none focus:border-plum" />
        <select name="category" defaultValue={sp.category ?? ""} className="h-11 rounded-full border border-line px-4 text-sm">
          <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.shortName}</option>)}
        </select>
        <button className={buttonClass("primary", "md")}>Filter</button>
      </form>

      {rows.length === 0 ? <p className="card p-8 text-center text-muted">No products here.</p> : (
        <ul className="space-y-3">
          {rows.map((p) => {
            const cover = [...p.product_images].sort((a, b) => a.sort - b.sort)[0];
            return (
              <li key={p.id} className="card flex flex-wrap items-start gap-4 p-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {cover
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={productImageUrl(cover.path)!} alt="" className="h-full w-full object-cover" />
                    : <div className="grid h-full place-items-center text-muted"><ImageOff size={20} aria-hidden /></div>}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/product/${p.id}`} className="font-semibold text-ink hover:text-plum">{p.title}</Link>
                    <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-semibold text-plum">{PRODUCT_STATUS_LABEL[p.status]}</span>
                  </div>
                  <p className="text-sm text-muted">{p.sellers?.shop_name} · {categoryBySlug(p.category_slug)?.shortName} · {rupees(p.price_paise)}{p.mrp_paise ? ` (MRP ${rupees(p.mrp_paise)})` : ""} · stock {p.stock}</p>
                  {p.status === "pending" && <p className="line-clamp-2 text-sm text-ink/75">{p.description}</p>}
                  <ProductStatusButtons id={p.id} status={p.status} />
                </div>
                <div className="flex items-center gap-1">
                  {p.status === "live" && <FeatureToggle id={p.id} featured={p.featured} />}
                  <Link href={`/admin/products/${p.id}`} className="grid h-9 w-9 place-items-center rounded-full text-plum hover:bg-plum/5" aria-label={`Edit ${p.title}`}><Pencil size={16} /></Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
