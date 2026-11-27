import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarHeart, Heart, LogOut, Package, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";
import { logoutAction } from "@/app/actions";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { FormAlert } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string; reset?: string }> }) {
  if (!isConfigured) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");
  const { data: p } = await supabase.from("profiles").select("full_name, phone, city, pincode, role, created_at").eq("id", user.id).single();
  const sp = await searchParams;
  const first = (p?.full_name || user.email || "").split(" ")[0];

  const tiles = [
    { href: "/orders", icon: Package, title: "My Orders", text: "Track and manage your orders" },
    { href: "/rentals", icon: CalendarHeart, title: "My Rentals", text: "Bookings, return dates and deposits" },
    { href: "/shop", icon: Heart, title: "Continue shopping", text: "Discover new women-run shops" },
    { href: "/seller/register", icon: Store, title: "Sell on SAKHYORA", text: "Turn your talent into a business" },
  ];

  return (
    <div className="container-page py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">My account</p>
          <h1 className="text-4xl font-semibold text-plum">Namaste, {first || "friend"}</h1>
          <p className="mt-1 text-sm text-muted">{user.email}{p?.created_at && ` · member since ${new Date(p.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`}</p>
        </div>
        <form action={logoutAction}><button className={buttonClass("outline", "md")}><LogOut size={16} aria-hidden /> Log out</button></form>
      </div>

      <div className="mt-6 space-y-3">
        {sp.welcome && <FormAlert ok message="Welcome to SAKHYORA! Your account is ready." />}
        {sp.reset && <FormAlert ok message="Your new password is saved." />}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(({ href, icon: Icon, title, text }) => (
          <Link key={href} href={href} className="card flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pink-soft"><Icon size={20} className="text-plum" aria-hidden /></span>
            <span><b className="block text-ink">{title}</b><span className="text-sm text-muted">{text}</span></span>
          </Link>
        ))}
      </div>

      <section className="card mt-8 p-6 sm:p-8">
        <h2 className="text-2xl font-semibold text-plum">Personal details</h2>
        <div className="gold-rule mt-3" />
        <p className="mb-6 mt-3 text-sm text-muted">Only you and the sellers you order from (for delivery) can see these.</p>
        <ProfileForm initial={{ full_name: p?.full_name ?? "", phone: p?.phone ?? "", city: p?.city ?? "", pincode: p?.pincode ?? "" }} />
      </section>
    </div>
  );
}
