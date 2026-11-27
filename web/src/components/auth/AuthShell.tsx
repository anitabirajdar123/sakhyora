import { BadgeCheck, HandHeart, ShieldCheck } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { isConfigured } from "@/lib/supabase/config";
import type { ReactNode } from "react";

/** Two-column layout for login / register / password pages: brand panel + form card. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="bg-cream/60">
      <div className="container-page grid min-h-[calc(100vh-150px)] items-center gap-10 py-12 lg:grid-cols-2">
        <aside className="relative hidden overflow-hidden rounded-[2rem] bg-plum p-10 text-cream lg:block">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-pink/25 blur-3xl" />
          <LogoMark size={64} inverted />
          <h2 className="mt-6 text-4xl font-semibold text-cream">Her Talent.<br />Her Business.<br /><span className="italic text-gold">Her World.</span></h2>
          <ul className="mt-10 space-y-4 text-cream/85">
            <li className="flex gap-3"><BadgeCheck className="shrink-0 text-gold" aria-hidden /> Shop from verified women-run home businesses</li>
            <li className="flex gap-3"><ShieldCheck className="shrink-0 text-gold" aria-hidden /> Secure payments and protected personal details</li>
            <li className="flex gap-3"><HandHeart className="shrink-0 text-gold" aria-hidden /> Track orders, rentals and bookings in one place</li>
          </ul>
        </aside>
        <div className="mx-auto w-full max-w-md">
          <div className="rounded-[1.5rem] border border-line bg-white p-7 shadow-[var(--shadow-card)] sm:p-9">
            <h1 className="text-3xl font-semibold text-plum">{title}</h1>
            <div className="gold-rule mt-3" />
            {subtitle && <p className="mt-3 text-sm text-muted">{subtitle}</p>}
            {!isConfigured && (
              <p className="mt-5 rounded-xl border border-dashed border-gold bg-gold-soft/50 px-4 py-3 text-sm text-[#7a5d0f]">
                Setup needed: accounts start working once the Supabase database is connected (README → Connect Supabase).
              </p>
            )}
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
