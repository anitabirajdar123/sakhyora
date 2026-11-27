import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMe } from "@/lib/session";
import { CheckoutClient, type Address } from "@/components/checkout/CheckoutClient";
import type { Quote } from "@/app/checkout/actions";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const me = await requireMe("/checkout");
  const supabase = await createClient();
  const [{ data: addresses }, { data: quote }] = await Promise.all([
    supabase.from("addresses").select("*").order("created_at", { ascending: false }),
    supabase.rpc("checkout_quote", { p_coupon: null }),
  ]);
  if (!quote || (quote as Quote).items === 0) redirect("/cart");
  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-semibold text-plum">Checkout</h1>
      <p className="mb-8 mt-1 text-sm text-muted">Each shop packs and sends its own parcel.</p>
      <CheckoutClient addresses={(addresses ?? []) as Address[]} initialQuote={quote as Quote} user={{ name: me.full_name }} />
    </div>
  );
}
