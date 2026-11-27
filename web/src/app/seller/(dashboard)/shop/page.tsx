import type { Metadata } from "next";
import { requireSeller } from "@/lib/session";
import { SellerForm } from "@/components/seller/SellerForm";

export const metadata: Metadata = { title: "Shop details", robots: { index: false } };

export default async function ShopDetailsPage() {
  const seller = await requireSeller();
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold text-plum">Shop details</h1>
      <div className="card p-6 sm:p-8"><SellerForm existing={seller} /></div>
    </div>
  );
}
