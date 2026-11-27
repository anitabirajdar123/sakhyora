import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgeCheck, CalendarCheck, IndianRupee, Store } from "lucide-react";
import { getMe, getMySeller } from "@/lib/session";
import { isConfigured } from "@/lib/supabase/config";
import { SellerForm } from "@/components/seller/SellerForm";
import { ButtonLink } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Seller Registration", description: "Open your shop on SAKHYORA — sell food, jewellery, décor, services and rentals." };

const STEPS = [
  { icon: Store, t: "Tell us about your shop", d: "Name, story, what you sell, where you are." },
  { icon: BadgeCheck, t: "Get verified", d: "Upload an ID proof (and FSSAI for food). We review in 1–2 days." },
  { icon: CalendarCheck, t: "Add products", d: "Photos, prices and stock — or rental and service details." },
  { icon: IndianRupee, t: "Start earning", d: "Orders and payouts arrive with Phase 6." },
];

export default async function SellerRegisterPage() {
  const me = await getMe();
  if (me && (await getMySeller())) redirect("/seller");

  return (
    <div className="container-page py-12">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">Become a seller</p>
        <h1 className="text-5xl font-semibold text-plum">Open your shop on SAKHYORA</h1>
        <div className="gold-rule mt-4" />
        <p className="mt-4 text-muted">Free to join. Sell homemade food, jewellery, home décor, digital services or festive rentals to customers across India.</p>
      </header>
      <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, t, d }, i) => (
          <li key={t} className="rounded-2xl border border-line bg-white p-5">
            <span className="flex items-center gap-2 text-xs font-bold text-pink">STEP {i + 1}</span>
            <Icon size={22} className="mt-2 text-plum" aria-hidden />
            <p className="mt-2 font-semibold text-ink">{t}</p><p className="text-sm text-muted">{d}</p>
          </li>
        ))}
      </ol>

      {!me ? (
        <div className="card mt-10 flex flex-col items-center gap-4 p-10 text-center">
          <h2 className="text-2xl font-semibold text-plum">First, create your account</h2>
          <p className="max-w-md text-sm text-muted">Your seller shop is linked to your SAKHYORA account. Create one (or log in), and you will come straight back here.</p>
          {!isConfigured && <p className="text-sm text-[#7a5d0f]">Setup needed: connect the Supabase database first (README).</p>}
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink href="/register?next=/seller/register">Create account</ButtonLink>
            <ButtonLink href="/login?next=/seller/register" variant="outline">I have an account</ButtonLink>
          </div>
        </div>
      ) : (
        <div className="card mt-10 p-6 sm:p-10"><SellerForm defaults={{ full_name: me.full_name, phone: me.phone }} /></div>
      )}
    </div>
  );
}
