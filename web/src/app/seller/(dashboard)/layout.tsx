import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, LayoutDashboard, Package, PlusCircle, ShoppingBag, Store } from "lucide-react";
import { getMySeller, requireMe } from "@/lib/session";
import type { ReactNode } from "react";

const NAV = [
  { href: "/seller", label: "Dashboard", icon: LayoutDashboard },
  { href: "/seller/orders", label: "Orders", icon: ShoppingBag },
  { href: "/seller/products", label: "My products", icon: Package },
  { href: "/seller/products/new", label: "Add product", icon: PlusCircle },
  { href: "/seller/shop", label: "Shop details", icon: Store },
];

export const dynamic = "force-dynamic";

/** Seller area: signed in, and has applied. Everyone else is sent to the application. */
export default async function SellerLayout({ children }: { children: ReactNode }) {
  await requireMe("/seller");
  const seller = await getMySeller();
  if (!seller) redirect("/seller/register");
  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-32 lg:self-start">
        <p className="px-3 text-xs font-semibold uppercase tracking-[0.18em] text-pink">Seller centre</p>
        <p className="mt-1 truncate px-3 font-display text-xl font-semibold text-plum">{seller.shop_name}</p>
        <nav className="mt-4 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Seller">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/80 hover:bg-plum/5 hover:text-plum">
              <Icon size={18} aria-hidden /> {label}
            </Link>
          ))}
          {seller.status === "approved" && (
            <Link href={`/sellers/${seller.slug}`} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/80 hover:bg-plum/5 hover:text-plum">
              <ExternalLink size={18} aria-hidden /> View my shop
            </Link>
          )}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
