import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireMe } from "@/lib/session";
import { productImageUrl, variantLabel } from "@/lib/catalog";
import { CheckoutClient, type Address, type CheckoutItem } from "@/components/checkout/CheckoutClient";
import type { Quote } from "@/app/checkout/actions";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

type Row = {
  id: number; qty: number; product_id: string;
  product_variants: { size: string; color: string; price_paise: number | null } | null;
  products: { title: string; price_paise: number; product_images: { path: string; sort: number }[]; sellers: { shop_name: string } | null } | null;
};

/** Cart → Address → Payment */
function Steps() {
  const steps = [{ label: "Cart", href: "/cart", done: true }, { label: "Address", done: false }, { label: "Payment", done: false }];
  return (
    <ol className="mb-8 flex items-center gap-2 text-sm" aria-label="Checkout steps">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-2">
          <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${s.done ? "bg-[#1e6b3a] text-white" : "bg-plum text-cream"}`}>
            {s.done ? <Check size={14} aria-hidden /> : i + 1}
          </span>
          {s.href ? <Link href={s.href} className="font-semibold text-ink hover:text-plum">{s.label}</Link> : <span className="font-semibold text-ink">{s.label}</span>}
          {i < steps.length - 1 && <span className="mx-1 h-px w-8 bg-line sm:w-14" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

export default async function CheckoutPage() {
  const me = await requireMe("/checkout");
  const supabase = await createClient();
  const [{ data: addresses }, { data: quote }, { data: cart }] = await Promise.all([
    supabase.from("addresses").select("*").order("created_at", { ascending: false }),
    supabase.rpc("checkout_quote", { p_coupon: null }),
    supabase.from("cart_items")
      .select("id, qty, product_id, product_variants(size, color, price_paise), products(title, price_paise, product_images(path, sort), sellers(shop_name))")
      .order("added_at").order("id"),
  ]);
  if (!quote || (quote as Quote).items === 0) redirect("/cart");
  const items: CheckoutItem[] = ((cart ?? []) as unknown as Row[]).filter((r) => r.products).map((r) => ({
    key: String(r.id), productId: r.product_id, title: r.products!.title, qty: r.qty,
    option: r.product_variants ? variantLabel(r.product_variants) : null,
    price: r.product_variants?.price_paise ?? r.products!.price_paise,
    shop: r.products!.sellers?.shop_name ?? "",
    image: productImageUrl([...r.products!.product_images].sort((a, b) => a.sort - b.sort)[0]?.path),
  }));
  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-semibold text-plum">Checkout</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Each shop packs and sends its own parcel.</p>
      <Steps />
      <CheckoutClient addresses={(addresses ?? []) as Address[]} initialQuote={quote as Quote} user={{ name: me.full_name }} items={items} />
    </div>
  );
}
