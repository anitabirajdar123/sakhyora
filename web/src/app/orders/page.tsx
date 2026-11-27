import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireMe } from "@/lib/session";
import { productImageUrl, rupees } from "@/lib/catalog";
import type { OrderRow } from "@/lib/orders";
import { StatusPill } from "@/components/orders/OrderView";
import { FormAlert } from "@/components/ui/form";
import { ButtonLink } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "My Orders", robots: { index: false } };
export const dynamic = "force-dynamic";

type Row = OrderRow & { sellers: { shop_name: string } | null; order_items: { title: string; image: string | null; qty: number; variant_label: string | null }[] };

export default async function MyOrders({ searchParams }: { searchParams: Promise<{ placed?: string }> }) {
  const me = await requireMe("/orders");
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select("*, sellers(shop_name), order_items(title, image, qty, variant_label)")
    .eq("customer_id", me.id).neq("status", "pending_payment").order("created_at", { ascending: false }).limit(50);
  const rows = (data ?? []) as Row[];
  const sp = await searchParams;

  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-semibold text-plum">My orders</h1>
      {sp.placed && <div className="mt-6"><FormAlert ok message="Thank you! Your order is placed. Each shop will confirm and send its part — you can follow it here." /></div>}
      {rows.length === 0 ? (
        <div className="card mx-auto mt-10 max-w-md p-10 text-center">
          <Package size={36} className="mx-auto text-gold" aria-hidden />
          <p className="mt-3 text-xl font-semibold text-plum">No orders yet</p>
          <ButtonLink href="/shop" className="mt-5">Start shopping</ButtonLink>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {rows.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="card flex flex-wrap items-center gap-4 p-5 transition hover:shadow-[var(--shadow-lift)]">
                <div className="flex -space-x-3">
                  {o.order_items.slice(0, 3).map((it, i) => (
                    <div key={i} className="h-14 w-14 overflow-hidden rounded-xl border-2 border-white bg-cream">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {it.image && <img src={productImageUrl(it.image)!} alt="" className="h-full w-full object-cover" />}
                    </div>
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold text-plum">{o.order_no}</p>
                  <p className="truncate text-sm text-ink">{o.order_items.map((i) => `${i.title}${i.variant_label ? ` (${i.variant_label})` : ""}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join(", ")}</p>
                  <p className="text-xs text-muted">{o.sellers?.shop_name} · {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <StatusPill status={o.status} />
                <p className="font-bold text-plum">{rupees(o.total)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
