import type { Metadata } from "next";
import Link from "next/link";
import { Eye, EyeOff, ImageOff, Pencil, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/session";
import { setVisibilityAction } from "@/app/seller/actions";
import { categoryBySlug } from "@/lib/categories";
import { PRODUCT_STATUS_LABEL, productImageUrl, rupees, type Product } from "@/lib/catalog";
import { ButtonLink } from "@/components/ui/primitives";
import { FormAlert } from "@/components/ui/form";

export const metadata: Metadata = { title: "My products", robots: { index: false } };

const TONE: Record<Product["status"], string> = {
  live: "bg-[#ecf7ef] text-[#1e6b3a]", pending: "bg-gold-soft text-[#7a5d0f]", draft: "bg-cream text-muted",
  rejected: "bg-pink-soft text-[#a3123f]", hidden: "bg-[#eee] text-muted",
};

export default async function SellerProducts({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const seller = await requireSeller();
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("*, product_images(path, sort)").eq("seller_id", seller.id).order("updated_at", { ascending: false });
  const products = (data ?? []) as (Product & { product_images: { path: string; sort: number }[] })[];
  const sp = await searchParams;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold text-plum">My products</h1>
        <ButtonLink href="/seller/products/new"><PlusCircle size={16} aria-hidden /> Add product</ButtonLink>
      </div>
      {sp.deleted && <FormAlert ok message="Product deleted." />}
      {products.length === 0 ? (
        <div className="card p-10 text-center"><p className="text-lg font-semibold text-plum">No products yet</p><p className="mt-1 text-sm text-muted">Add your first product — it takes about two minutes.</p></div>
      ) : (
        <ul className="space-y-3">
          {products.map((p) => {
            const cover = [...p.product_images].sort((a, b) => a.sort - b.sort)[0];
            return (
              <li key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {cover
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={productImageUrl(cover.path)!} alt="" className="h-full w-full object-cover" />
                    : <div className="grid h-full place-items-center text-muted"><ImageOff size={20} aria-hidden /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{p.title}</p>
                  <p className="text-xs text-muted">{categoryBySlug(p.category_slug)?.shortName} · {rupees(p.price_paise)} · stock {p.stock}</p>
                  {p.status === "rejected" && p.review_note && <p className="mt-1 text-xs text-pink">Needs changes: {p.review_note}</p>}
                  {p.product_images.length === 0 && <p className="mt-1 text-xs text-[#7a5d0f]">Add at least one photo.</p>}
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[p.status]}`}>{PRODUCT_STATUS_LABEL[p.status]}</span>
                <div className="flex gap-2">
                  {(p.status === "live" || p.status === "hidden") && (
                    <form action={setVisibilityAction.bind(null, p.id, p.status === "hidden")}>
                      <button className="grid h-9 w-9 place-items-center rounded-full text-plum hover:bg-plum/5" aria-label={p.status === "hidden" ? "Show in shop" : "Hide from shop"}>
                        {p.status === "hidden" ? <Eye size={17} /> : <EyeOff size={17} />}
                      </button>
                    </form>
                  )}
                  <Link href={`/seller/products/${p.id}`} className="grid h-9 w-9 place-items-center rounded-full text-plum hover:bg-plum/5" aria-label={`Edit ${p.title}`}><Pencil size={17} /></Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
