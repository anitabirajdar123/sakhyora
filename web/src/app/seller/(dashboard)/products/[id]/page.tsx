import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/session";
import { deleteProductAction } from "@/app/seller/actions";
import { PRODUCT_STATUS_LABEL, type Product, type Variant } from "@/lib/catalog";
import { ProductForm } from "@/components/seller/ProductForm";
import { ImageManager } from "@/components/seller/ImageManager";
import { FormAlert } from "@/components/ui/form";

export const metadata: Metadata = { title: "Edit product", robots: { index: false } };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const seller = await requireSeller();
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("*").eq("id", id).eq("seller_id", seller.id).maybeSingle();
  if (!data) notFound();
  const product = data as Product;
  const [{ data: images }, { data: variants }] = await Promise.all([
    supabase.from("product_images").select("id, path").eq("product_id", id).order("sort"),
    supabase.from("product_variants").select("*").eq("product_id", id).order("sort"),
  ]);
  const sp = await searchParams;

  return (
    <div className="space-y-6">
      <Link href="/seller/products" className="inline-flex items-center gap-1 text-sm font-medium text-plum hover:text-pink"><ArrowLeft size={15} aria-hidden /> My products</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold text-plum">Edit product</h1>
        <span className="rounded-full bg-cream px-3 py-1 text-sm font-semibold text-plum">{PRODUCT_STATUS_LABEL[product.status]}</span>
      </div>
      {sp.created && <FormAlert ok message="Saved! Now add photos — products with good photos sell much better." />}
      {product.status === "rejected" && product.review_note && <FormAlert message={`Our team asked for changes: ${product.review_note}`} />}

      <section className="card p-6 sm:p-8">
        <h2 className="mb-4 text-2xl font-semibold text-plum">Photos</h2>
        <ImageManager sellerId={seller.id} productId={product.id} images={images ?? []} />
      </section>
      <section className="card p-6 sm:p-8">
        <h2 className="mb-4 text-2xl font-semibold text-plum">Details</h2>
        <ProductForm product={product} allowed={seller.categories} variants={(variants ?? []) as Variant[]} />
      </section>
      <form action={deleteProductAction.bind(null, product.id)} className="flex justify-end">
        <button className="inline-flex items-center gap-2 text-sm font-semibold text-pink hover:underline"><Trash2 size={15} aria-hidden /> Delete this product</button>
      </form>
    </div>
  );
}
