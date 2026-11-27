import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { categoryBySlug } from "@/lib/categories";
import { PRODUCT_STATUS_LABEL, type Product } from "@/lib/catalog";
import { AdminImages, ProductQuickEdit, ProductStatusButtons } from "@/components/admin/AdminProductTools";
import { FeatureToggle } from "@/components/admin/ReviewControls";

export const metadata: Metadata = { title: "Admin · Edit product", robots: { index: false } };

export default async function AdminProductEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("*, sellers(shop_name, slug)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const p = data as Product & { sellers: { shop_name: string; slug: string } | null };
  const { data: images } = await supabase.from("product_images").select("id, path").eq("product_id", id).order("sort");

  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="inline-flex items-center gap-1 text-sm font-medium text-plum hover:text-pink"><ArrowLeft size={15} aria-hidden /> All products</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-plum">{p.title}</h1>
          <p className="text-sm text-muted">{p.sellers?.shop_name} · {categoryBySlug(p.category_slug)?.name} · {PRODUCT_STATUS_LABEL[p.status]}</p>
        </div>
        <div className="flex items-center gap-2">
          {p.status === "live" && <><span className="text-sm text-muted">Feature</span><FeatureToggle id={p.id} featured={p.featured} /></>}
          <Link href={`/product/${p.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-plum hover:underline"><ExternalLink size={14} /> View</Link>
        </div>
      </div>
      <section className="card p-6"><h2 className="mb-3 text-xl font-semibold text-plum">Status</h2><ProductStatusButtons id={p.id} status={p.status} /></section>
      <section className="card p-6"><h2 className="mb-3 text-xl font-semibold text-plum">Photos</h2><AdminImages productId={p.id} images={images ?? []} /></section>
      <section className="card p-6"><h2 className="mb-3 text-xl font-semibold text-plum">Details, price & sale</h2>
        <ProductQuickEdit id={p.id} initial={{ title: p.title, description: p.description, price: p.price_paise / 100, mrp: p.mrp_paise == null ? null : p.mrp_paise / 100, stock: p.stock }} />
      </section>
    </div>
  );
}
