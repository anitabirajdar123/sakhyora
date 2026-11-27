import type { Metadata } from "next";
import Link from "next/link";
import { Lock, ShoppingBag, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireMe } from "@/lib/session";
import { productImageUrl, rupees } from "@/lib/catalog";
import { CartLine, type Line } from "@/components/cart/CartLine";
import { ButtonLink, buttonClass } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Your Cart", robots: { index: false } };

export const dynamic = "force-dynamic";

type Row = {
  product_id: string; qty: number;
  products: { id: string; title: string; price_paise: number; stock: number; status: string; seller_id: string;
    product_images: { path: string; sort: number }[]; sellers: { shop_name: string; slug: string } | null } | null;
};

export default async function CartPage() {
  await requireMe("/cart");
  const supabase = await createClient();
  const { data } = await supabase.from("cart_items")
    .select("product_id, qty, products(id, title, price_paise, stock, status, seller_id, product_images(path, sort), sellers(shop_name, slug))")
    .order("added_at");
  const rows = (data ?? []) as unknown as Row[];

  // Group by seller: each shop packs and sends its own parcel.
  const groups = new Map<string, { shop: string; slug: string; lines: Line[] }>();
  for (const r of rows) {
    const p = r.products;
    const key = p?.seller_id ?? "unavailable";
    if (!groups.has(key)) groups.set(key, { shop: p?.sellers?.shop_name ?? "Unavailable items", slug: p?.sellers?.slug ?? "", lines: [] });
    groups.get(key)!.lines.push({
      productId: r.product_id, title: p?.title ?? "This item", qty: r.qty, price: p?.price_paise ?? 0, stock: p?.stock ?? 0,
      available: !!p && p.status === "live",
      image: productImageUrl([...(p?.product_images ?? [])].sort((a, b) => a.sort - b.sort)[0]?.path),
    });
  }
  const lines = [...groups.values()].flatMap((g) => g.lines);
  const subtotal = lines.filter((l) => l.available).reduce((s, l) => s + l.price * l.qty, 0);
  const items = lines.filter((l) => l.available).reduce((s, l) => s + l.qty, 0);
  const blocked = lines.some((l) => !l.available || l.qty > l.stock);

  if (!lines.length) {
    return (
      <div className="container-page py-20">
        <div className="mx-auto max-w-md rounded-[2rem] border border-line bg-white p-10 text-center shadow-[var(--shadow-card)]">
          <ShoppingBag size={40} className="mx-auto text-gold" aria-hidden />
          <h1 className="mt-4 text-3xl font-semibold text-plum">Your cart is empty</h1>
          <p className="mt-2 text-muted">Discover handmade jewellery, homemade food and décor from women-run shops.</p>
          <ButtonLink href="/shop" className="mt-6">Start shopping</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-semibold text-plum">Your cart</h1>
      <p className="mt-1 text-sm text-muted">{items} {items === 1 ? "item" : "items"} from {groups.size} {groups.size === 1 ? "shop" : "shops"}</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {[...groups.entries()].map(([key, g]) => (
            <section key={key} className="card px-5 sm:px-6">
              <h2 className="flex items-center gap-2 border-b border-line py-4 font-sans text-base font-semibold text-ink">
                <Store size={17} className="text-plum" aria-hidden />
                {g.slug ? <Link href={`/sellers/${g.slug}`} className="hover:text-plum">{g.shop}</Link> : g.shop}
              </h2>
              <ul className="divide-y divide-line">{g.lines.map((l) => <CartLine key={l.productId} line={l} />)}</ul>
            </section>
          ))}
        </div>
        <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-32">
          <h2 className="text-2xl font-semibold text-plum">Summary</h2>
          <div className="flex justify-between text-sm"><span className="text-muted">Items ({items})</span><span className="font-semibold">{rupees(subtotal)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-muted">Delivery & coupons</span><span className="text-muted">At checkout</span></div>
          <div className="flex justify-between border-t border-line pt-4 text-lg font-bold"><span>Subtotal</span><span className="text-plum">{rupees(subtotal)}</span></div>
          {blocked ? (
            <>
              <button disabled className={buttonClass("primary", "lg", "w-full")}><Lock size={16} aria-hidden /> Checkout</button>
              <p className="text-center text-xs text-pink">Fix the items marked in red first.</p>
            </>
          ) : (
            <Link href="/checkout" className={buttonClass("primary", "lg", "w-full")}><Lock size={16} aria-hidden /> Checkout securely</Link>
          )}
          <Link href="/shop" className="block text-center text-sm font-semibold text-plum hover:text-pink">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
