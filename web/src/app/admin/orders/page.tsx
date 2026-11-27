import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { rupees } from "@/lib/catalog";
import { ORDER_STATUS_LABEL, type OrderRow, type OrderStatus } from "@/lib/orders";
import { StatusPill } from "@/components/orders/OrderView";
import { buttonClass } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Admin · Orders", robots: { index: false } };

const FILTERS: (OrderStatus | "all")[] = ["all", "placed", "accepted", "packed", "shipped", "delivered", "cancelled", "pending_payment"];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; refund?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("orders").select("id, order_no, status, total, commission_paise, ship_name, created_at, refund_status, sellers(shop_name)")
    .order("created_at", { ascending: false }).limit(100);
  if (sp.status && sp.status !== "all") query = query.eq("status", sp.status);
  if (sp.refund === "due") query = query.eq("refund_status", "due");
  if (sp.q) query = query.or(`order_no.ilike.%${sp.q.replace(/[^\w-]/g, "")}%,ship_name.ilike.%${sp.q.replace(/[^\w\s]/g, "")}%`);
  const { data } = await query;
  const rows = (data ?? []) as unknown as (OrderRow & { sellers: { shop_name: string } | null })[];
  const current = sp.refund === "due" ? "refund" : sp.status ?? "all";

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold text-plum">Orders</h1>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={f === "all" ? "/admin/orders" : `/admin/orders?status=${f}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${current === f ? "bg-plum text-cream" : "bg-white text-ink ring-1 ring-line hover:ring-plum"}`}>
            {f === "all" ? "All" : ORDER_STATUS_LABEL[f]}
          </Link>
        ))}
        <Link href="/admin/orders?refund=due" className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${current === "refund" ? "bg-pink text-white" : "bg-white text-pink ring-1 ring-pink/40"}`}>Refunds due</Link>
      </div>
      <form className="flex gap-2" action="/admin/orders">
        <input name="q" defaultValue={sp.q} placeholder="Search order no. or customer name" className="h-11 flex-1 rounded-full border border-line px-4 text-sm outline-none focus:border-plum" />
        <button className={buttonClass("primary", "md")}>Search</button>
      </form>
      {rows.length === 0 ? <p className="card p-8 text-center text-muted">No orders here.</p> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted"><tr><th className="p-4">Order</th><th>Customer</th><th>Shop</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Commission</th><th className="p-4">Date</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-cream/50">
                  <td className="p-4"><Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-plum hover:underline">{o.order_no}</Link>
                    {o.refund_status === "due" && <span className="ml-2 rounded-full bg-pink px-2 py-0.5 text-[10px] font-bold text-white">REFUND</span>}</td>
                  <td>{o.ship_name}</td><td>{o.sellers?.shop_name}</td><td><StatusPill status={o.status} /></td>
                  <td className="text-right font-semibold">{rupees(o.total)}</td><td className="text-right text-muted">{rupees(o.commission_paise)}</td>
                  <td className="p-4 text-xs text-muted">{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
