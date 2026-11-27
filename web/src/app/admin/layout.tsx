import Link from "next/link";
import { BarChart3, MessageSquareHeart, Package, Palette, Percent, ShoppingBag, Store, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/session";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

/** Admin area: every page here is for admins only (checked again by the database on every action). */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: s } = await supabase.rpc("admin_stats");
  const nav = [
    { href: "/admin", label: "Dashboard", icon: BarChart3 },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag, badge: s?.orders_open, tone: "plum" },
    { href: "/admin/products", label: "Products", icon: Package, badge: s?.products_waiting },
    { href: "/admin/sellers", label: "Sellers", icon: Store, badge: s?.sellers_waiting },
    { href: "/admin/customers", label: "Customers", icon: Users },
    { href: "/admin/discounts", label: "Discounts", icon: Percent },
    { href: "/admin/feedback", label: "Feedback", icon: MessageSquareHeart, badge: s?.messages_new },
    { href: "/admin/content", label: "Content & settings", icon: Palette },
  ];
  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-32 lg:self-start">
        <p className="px-3 text-xs font-semibold uppercase tracking-[0.18em] text-pink">Admin</p>
        <p className="px-3 font-display text-xl font-semibold text-plum">Control panel</p>
        <nav className="mt-4 flex gap-1 overflow-x-auto pb-2 lg:flex-col" aria-label="Admin">
          {nav.map(({ href, label, icon: Icon, badge, tone }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/80 hover:bg-plum/5 hover:text-plum">
              <Icon size={18} aria-hidden /> <span className="flex-1">{label}</span>
              {badge ? <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone === "plum" ? "bg-plum text-cream" : "bg-pink text-white"}`}>{badge}</span> : null}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
