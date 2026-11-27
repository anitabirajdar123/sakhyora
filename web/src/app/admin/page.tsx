import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowRight, IndianRupee, Landmark, Package, ShoppingBag, Store, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { rupees } from "@/lib/catalog";
import { ORDER_STATUS_LABEL, ORDER_TONE, type OrderRow } from "@/lib/orders";

export const metadata: Metadata = { title: "Admin · Dashboard", robots: { index: false } };

interface Stats {
  customers: number; sellers_live: number; sellers_waiting: number; products_live: number; products_waiting: number;
  orders_today: number; orders_open: number; sales_today: number; sales_30d: number; commission_30d: number;
  refunds_due: number; messages_new: number; daily: { day: string; sales: number; orders: number }[];
}

export default async function AdminDashboard() {
  const supabase = await createClient();
  const [{ data }, { data: recent }] = await Promise.all([
    supabase.rpc("admin_stats"),
    supabase.from("orders").select("id, order_no, status, total, ship_name, created_at").neq("status", "pending_payment").order("created_at", { ascending: false }).limit(8),
  ]);
  const s = data as Stats;
  const max = Math.max(1, ...s.daily.map((d) => d.sales));
  const todo = [
    s.sellers_waiting && { href: "/admin/sellers?status=pending", text: `${s.sellers_waiting} seller application${s.sellers_waiting > 1 ? "s" : ""} to review` },
    s.products_waiting && { href: "/admin/products?status=pending", text: `${s.products_waiting} product${s.products_waiting > 1 ? "s" : ""} waiting to be published` },
    s.refunds_due && { href: "/admin/orders?refund=due", text: `${s.refunds_due} refund${s.refunds_due > 1 ? "s" : ""} to send` },
    s.messages_new && { href: "/admin/feedback", text: `${s.messages_new} new message${s.messages_new > 1 ? "s" : ""}` },
  ].filter(Boolean) as { href: string; text: string }[];

  const tiles = [
    { icon: IndianRupee, label: "Sales today", value: rupees(s.sales_today), sub: `${s.orders_today} orders` },
    { icon: ShoppingBag, label: "Sales · 30 days", value: rupees(s.sales_30d), sub: `${s.orders_open} orders in progress` },
    { icon: Landmark, label: "Commission · 30 days", value: rupees(s.commission_30d), sub: "SAKHYORA's earnings" },
    { icon: Store, label: "Live shops", value: s.sellers_live, sub: `${s.sellers_waiting} waiting` },
    { icon: Package, label: "Live products", value: s.products_live, sub: `${s.products_waiting} in review` },
    { icon: Users, label: "Accounts", value: s.customers, sub: "customers, sellers and admins" },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-semibold text-plum">Dashboard</h1>

      {todo.length > 0 && (
        <section className="rounded-2xl border border-gold/60 bg-gold-soft/40 p-5">
          <p className="flex items-center gap-2 font-semibold text-[#6b5210]"><AlertCircle size={18} aria-hidden /> Needs your attention</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {todo.map((t) => <li key={t.href}><Link href={t.href} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm font-medium text-ink hover:text-plum">{t.text}<ArrowRight size={16} aria-hidden /></Link></li>)}
          </ul>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map(({ icon: Icon, label, value, sub }) => (
          <div key={label} className="card flex items-start gap-4 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pink-soft"><Icon size={20} className="text-plum" aria-hidden /></span>
            <span><span className="block text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
              <span className="block text-2xl font-bold text-plum">{value}</span><span className="text-xs text-muted">{sub}</span></span>
          </div>
        ))}
      </div>

      <section className="card p-6">
        <h2 className="text-2xl font-semibold text-plum">Sales · last 14 days</h2>
        <div className="mt-6 flex h-48 items-end gap-2" role="img" aria-label="Daily sales chart">
          {s.daily.map((d) => (
            <div key={d.day} className="group flex flex-1 flex-col items-center gap-1">
              <span className="invisible whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] text-white group-hover:visible">{rupees(d.sales)} · {d.orders}</span>
              <div className="w-full rounded-t-md bg-gradient-to-t from-plum to-pink/80 transition-all" style={{ height: `${Math.max(2, (d.sales / max) * 140)}px` }} />
              <span className="text-[10px] text-muted">{new Date(d.day).getDate()}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-2xl font-semibold text-plum">Latest orders</h2>
          <Link href="/admin/orders" className="text-sm font-semibold text-plum hover:text-pink">All orders</Link></div>
        {!recent?.length ? <p className="text-sm text-muted">No orders yet.</p> : (
          <ul className="divide-y divide-line">
            {(recent as Pick<OrderRow, "id" | "order_no" | "status" | "total" | "ship_name" | "created_at">[]).map((o) => (
              <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 py-3 text-sm hover:text-plum">
                <span className="font-mono font-semibold">{o.order_no}</span><span className="text-muted">{o.ship_name}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ORDER_TONE[o.status]}`}>{ORDER_STATUS_LABEL[o.status]}</span>
                <span className="ml-auto font-semibold">{rupees(o.total)}</span>
                <span className="text-xs text-muted">{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
