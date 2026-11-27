import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "@/components/seller/ProductForm";

export const metadata: Metadata = { title: "Admin · Add product", robots: { index: false } };

export default async function AdminNewProduct() {
  const supabase = await createClient();
  const { data } = await supabase.from("sellers").select("id, shop_name").eq("status", "approved").order("shop_name");
  const shops = data ?? [];
  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="inline-flex items-center gap-1 text-sm font-medium text-plum hover:text-pink"><ArrowLeft size={15} aria-hidden /> All products</Link>
      <div>
        <h1 className="text-4xl font-semibold text-plum">Add a product</h1>
        <p className="mt-1 text-sm text-muted">Choose the shop it belongs to and fill in the details. You add photos on the next screen.</p>
      </div>
      {shops.length === 0 ? (
        <div className="card space-y-2 p-6 text-sm">
          <p className="font-semibold text-plum">There is no approved shop yet.</p>
          <p className="text-muted">
            Approve a seller under <Link href="/admin/sellers" className="font-semibold underline">Sellers</Link> first. To sell under
            SAKHYORA&apos;s own name, open a shop for yourself from <Link href="/seller/register" className="font-semibold underline">Become a seller</Link> and
            approve it — your admin access stays.
          </p>
        </div>
      ) : (
        <div className="card p-6 sm:p-8"><ProductForm allowed={[]} shops={shops} /></div>
      )}
    </div>
  );
}
