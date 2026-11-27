import type { Metadata } from "next";
import { requireSeller } from "@/lib/session";
import { ProductForm } from "@/components/seller/ProductForm";

export const metadata: Metadata = { title: "Add product", robots: { index: false } };

export default async function NewProductPage() {
  const seller = await requireSeller();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold text-plum">Add a product</h1>
        <p className="mt-1 text-sm text-muted">Fill in the details first; you add photos on the next screen.</p>
      </div>
      <div className="card p-6 sm:p-8"><ProductForm allowed={seller.categories} /></div>
    </div>
  );
}
