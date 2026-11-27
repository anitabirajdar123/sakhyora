import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CouponEditor, type CouponRow } from "@/components/admin/CouponEditor";

export const metadata: Metadata = { title: "Admin · Discounts", robots: { index: false } };

export default async function AdminDiscounts() {
  const supabase = await createClient();
  const [{ data: coupons }, { data: uses }] = await Promise.all([
    supabase.from("coupons").select("*").order("created_at", { ascending: false }),
    supabase.from("checkouts").select("coupon_code").not("coupon_code", "is", null).neq("payment_status", "failed"),
  ]);
  const used = new Map<string, number>();
  for (const u of uses ?? []) used.set(u.coupon_code, (used.get(u.coupon_code) ?? 0) + 1);
  const rows = (coupons ?? []).map((c) => ({ ...c, used: used.get(c.code) ?? 0 })) as CouponRow[];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold text-plum">Discounts</h1>
        <p className="mt-1 text-sm text-muted">Coupon codes customers enter at checkout. For a sale on one product, edit it in <Link href="/admin/products" className="font-semibold text-plum underline">Products</Link> and set an MRP above the price.</p>
      </div>
      <CouponEditor coupons={rows} />
    </div>
  );
}
