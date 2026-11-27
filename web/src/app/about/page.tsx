import type { Metadata } from "next";
import { BadgeCheck, HandHeart, Leaf, ShieldCheck, Sparkles, Users } from "lucide-react";
import { HowItWorks } from "@/components/home/Sections";
import { ButtonLink } from "@/components/ui/primitives";
import { CATEGORIES } from "@/lib/categories";

export const metadata: Metadata = { title: "About SAKHYORA", description: "SAKHYORA is a marketplace for women running home businesses — food, jewellery, décor, digital services and festive rentals." };

const VALUES = [
  { icon: HandHeart, title: "Her business first", text: "Low commission and clear payouts, so the woman who made it keeps most of every rupee." },
  { icon: BadgeCheck, title: "Verified sellers", text: "Every seller is checked before her shop goes live. Food sellers show their FSSAI registration." },
  { icon: ShieldCheck, title: "Safe for customers", text: "Secure online payments, protected personal details, and a clear refund and deposit policy." },
  { icon: Leaf, title: "Handmade & honest", text: "Real photos, real descriptions and real reviews — from real home businesses." },
];

export default function AboutPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-page grid items-center gap-10 py-16 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">About SAKHYORA</p>
            <h1 className="mt-2 text-5xl font-semibold leading-tight text-plum">Her Talent. Her Business. <span className="italic text-pink">Her World.</span></h1>
            <div className="gold-rule mt-5" />
            <p className="mt-5 text-lg text-muted">
              Across India, women run remarkable businesses from home — ladoos that sell out by noon, bridal jewellery, torans for every festival,
              Instagram posts for local shops, and wardrobes full of lehengas worn once. SAKHYORA brings them all to one trusted place.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[["6", "ways to shop"], ["100%", "women-run shops"], ["4", "ways to sell: buy, order fresh, book, rent"], ["1", "account for web and app"]].map(([n, t]) => (
              <div key={t} className="card p-6"><p className="font-display text-4xl font-semibold text-plum">{n}</p><p className="mt-1 text-sm text-muted">{t}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pt-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold text-plum">Why we exist</h2>
            <div className="gold-rule mt-3" />
            <div className="mt-5 space-y-4 text-ink/85">
              <p>A home business usually lives on WhatsApp groups and word of mouth. That works — until she wants customers beyond her street, a safe way to take payment, or a calendar so the same lehenga is not promised to two brides.</p>
              <p>SAKHYORA gives every seller a proper shop, secure payments, rental and booking tools, and a dashboard that shows exactly what she earned. Customers get something rare: unique, handmade things, made with care by a real person.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-line bg-white p-5">
                <Icon size={22} className="text-gold" aria-hidden />
                <h3 className="mt-3 font-sans text-base font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pt-16">
        <h2 className="text-3xl font-semibold text-plum">What you will find</h2>
        <div className="gold-rule mt-3" />
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => { const I = c.icon; return (
            <li key={c.slug} className="flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-line">
              <I size={20} className="mt-0.5 shrink-0 text-plum" aria-hidden /><span><b className="block text-ink">{c.name}</b><span className="text-sm text-muted">{c.blurb}</span></span>
            </li>); })}
        </ul>
      </section>

      <HowItWorks />

      <section className="container-page pt-16">
        <div className="flex flex-col items-center gap-5 rounded-[2rem] bg-plum px-6 py-12 text-center text-cream">
          <Users size={30} className="text-gold" aria-hidden />
          <h2 className="text-3xl font-semibold text-cream">Be part of the change</h2>
          <p className="max-w-xl text-cream/80">Shop from a woman-run business today — or open your own shop and start selling.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink href="/categories" variant="light">Explore Marketplace</ButtonLink>
            <ButtonLink href="/seller/register" variant="accent"><Sparkles size={16} aria-hidden /> Become a Seller</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
