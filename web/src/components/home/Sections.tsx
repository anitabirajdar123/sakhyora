import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarCheck, HandHeart, IndianRupee, MapPin, PackageCheck, Quote, Search, ShieldCheck, Sparkles, Store, Truck, Upload } from "lucide-react";
import { CATEGORIES, categoryBySlug } from "@/lib/categories";
import { FEATURED, RENTALS, SELLERS, TESTIMONIALS, TRENDING, type PreviewProduct } from "@/lib/preview-content";
import { CategoryCard, ProductCard, ViewAll } from "@/components/cards/Cards";
import { Badge, ButtonLink, Rating, SectionHeading, inr } from "@/components/ui/primitives";
import { LogoMark } from "@/components/brand/Logo";

/* ---------------- Hero ---------------- */
export function Hero({ title = "Empowering Women Entrepreneurs", subtitle = "Shop unique products, book services and support home businesses.", image = null }: { title?: string; subtitle?: string; image?: string | null }) {
  const [first, ...rest] = title.split(" ");
  return (
    <section className="relative overflow-hidden bg-cream">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-pink-soft/70 blur-3xl" />
      <div className="container-page relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold/50 bg-white/70 px-3.5 py-1 text-xs font-semibold text-plum">
            <Sparkles size={14} className="text-gold" aria-hidden /> Made by women · Loved across India
          </p>
          <h1 className="text-[2.6rem] font-semibold leading-[1.08] text-plum sm:text-6xl">
            {title === "Empowering Women Entrepreneurs" ? <>Empowering <span className="italic text-pink">Women</span><br />Entrepreneurs</> : <>{first} <span className="italic text-pink">{rest.join(" ")}</span></>}
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">{subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/shop" size="lg">Explore Marketplace <ArrowRight size={18} aria-hidden /></ButtonLink>
            <ButtonLink href="/seller/register" size="lg" variant="outline">Start Selling</ButtonLink>
          </div>
          <ul className="mt-10 grid max-w-lg grid-cols-3 gap-4 text-sm">
            {[[BadgeCheck, "Verified sellers"], [ShieldCheck, "Secure payments"], [HandHeart, "Women-run"]].map(([Icon, t]) => {
              const I = Icon as typeof BadgeCheck;
              return <li key={t as string} className="flex items-center gap-2 text-ink/80"><I size={18} className="shrink-0 text-gold" aria-hidden /> {t as string}</li>;
            })}
          </ul>
        </div>

        {/* Visual: replace with real photography of a seller at work when available. */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[2rem] bg-gradient-to-br from-plum via-plum-light to-plum-dark shadow-[var(--shadow-lift)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {image && <img src={image} alt="" className="absolute inset-0 z-10 h-full w-full object-cover" />}
            <svg className="absolute inset-0 h-full w-full opacity-[0.12]" aria-hidden><defs><pattern id="p" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M22 6c4 4.5 4 10 0 14-4-4-4-9.5 0-14Z" fill="#D4AF37" /></pattern></defs><rect width="100%" height="100%" fill="url(#p)" /></svg>
            <div className="absolute inset-0 grid place-items-center">
              <div className="grid h-44 w-44 place-items-center rounded-full border border-gold/50 bg-white/10 backdrop-blur-sm sm:h-56 sm:w-56">
                <LogoMark size={120} inverted title="" />
              </div>
            </div>
          </div>
          <FloatCard className="-left-4 top-8 sm:-left-10" icon={PackageCheck} title="Order delivered" text="Besan ladoo · Solapur" />
          <FloatCard className="-right-3 bottom-10 sm:-right-8" icon={CalendarCheck} title="Lehenga booked" text="15–17 Dec · ₹2,499" />
          <div className="absolute -bottom-5 left-8 rounded-2xl bg-white px-4 py-3 shadow-[var(--shadow-card)]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Six ways to shop</p>
            <div className="mt-1 flex -space-x-1.5">
              {CATEGORIES.map((c) => { const I = c.icon; return <span key={c.slug} className="grid h-7 w-7 place-items-center rounded-full bg-cream ring-2 ring-white"><I size={14} className="text-plum" aria-hidden /></span>; })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FloatCard({ className, icon: Icon, title, text }: { className: string; icon: typeof PackageCheck; title: string; text: string }) {
  return (
    <div className={`absolute flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[var(--shadow-card)] ${className}`}>
      <span className="grid h-9 w-9 place-items-center rounded-full bg-pink-soft"><Icon size={18} className="text-pink" aria-hidden /></span>
      <span><b className="block text-sm text-ink">{title}</b><span className="text-xs text-muted">{text}</span></span>
    </div>
  );
}

/* ---------------- Categories ---------------- */
export function CategoryGrid() {
  return (
    <section className="container-page pt-20">
      <SectionHeading eyebrow="Explore" title="Shop by category" subtitle="Six ways to discover talent from home businesses near you." action={<ViewAll href="/categories" label="All categories" />} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {CATEGORIES.map((c) => <CategoryCard key={c.slug} category={c} />)}
      </div>
    </section>
  );
}

/* ---------------- Product rails ---------------- */
export function ProductRail({ eyebrow, title, subtitle, items, href }: { eyebrow: string; title: string; subtitle?: string; items: PreviewProduct[]; href: string }) {
  return (
    <section className="container-page pt-20">
      <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} action={<ViewAll href={href} />} />
      <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} item={p} />)}
      </div>
    </section>
  );
}

export const FeaturedProducts = () => <ProductRail eyebrow="Handpicked" title="Featured products" subtitle="Loved by our community this week." items={FEATURED} href="/shop?sort=featured" />;
export const TrendingProducts = () => <ProductRail eyebrow="Popular now" title="Trending products" items={TRENDING} href="/shop?sort=trending" />;

/* ---------------- Rentals ---------------- */
export function RentalCollections() {
  return (
    <section className="mt-20 bg-gradient-to-b from-pink-soft/60 to-ivory py-20">
      <div className="container-page">
        <SectionHeading eyebrow="Wear it, return it" title="Popular rental collections"
          subtitle="Bridal and festive outfits and jewellery on rent — pick your dates, pay a refundable deposit, return after the function."
          action={<ViewAll href="/category/rental-dresses" label="All rentals" />} />
        <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {RENTALS.map((p) => <ProductCard key={p.id} item={p} />)}
        </div>
        <ol className="mt-10 grid gap-3 sm:grid-cols-4">
          {["Choose dates", "Check availability", "Pay rent + deposit", "Return & get deposit back"].map((s, i) => (
            <li key={s} className="flex items-center gap-3 rounded-xl bg-white/80 px-4 py-3 text-sm font-medium text-ink">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-plum text-xs font-bold text-cream">{i + 1}</span>{s}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- Sellers ---------------- */
export function FeaturedSellers() {
  return (
    <section className="container-page pt-20">
      <SectionHeading eyebrow="Meet the makers" title="Featured women entrepreneurs" action={<Badge tone="sample">Sample stories</Badge>} />
      <div className="grid gap-5 md:grid-cols-3">
        {SELLERS.map((s) => {
          const c = categoryBySlug(s.category)!;
          const Icon = c.icon;
          return (
            <article key={s.name} className="card flex flex-col gap-4 p-6">
              <div className="flex items-center gap-4">
                <span className={`grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br ${c.tint} font-display text-xl font-semibold text-plum ring-2 ring-gold/50`}>
                  {s.owner.split(" ").map((w) => w[0]).join("")}
                </span>
                <div>
                  <h3 className="flex items-center gap-1 font-sans text-base font-semibold text-ink">{s.name} <BadgeCheck size={16} className="text-gold" aria-label="Verified seller" /></h3>
                  <p className="flex items-center gap-1 text-xs text-muted"><MapPin size={12} aria-hidden /> {s.owner} · {s.city}</p>
                </div>
              </div>
              <p className="text-sm text-muted">“{s.line}”</p>
              <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-plum"><Icon size={15} aria-hidden /> {c.shortName}</span>
                <span className="text-xs text-muted">Seller since {s.since}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- How it works ---------------- */
export function HowItWorks() {
  const steps = [
    { icon: Search, title: "Discover", text: "Browse six categories from verified women sellers near you and across India." },
    { icon: ShieldCheck, title: "Order, book or rent", text: "Pay securely online. For rentals, pick your dates; for services, pick a package." },
    { icon: Truck, title: "Receive & enjoy", text: "Track your order, collect it, or have it delivered — then leave a review." },
    { icon: HandHeart, title: "Support her dream", text: "Most of every rupee goes straight to the woman who made it." },
  ];
  return (
    <section id="how" className="container-page pt-20">
      <SectionHeading center eyebrow="Simple & safe" title="How SAKHYORA works" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="relative rounded-2xl border border-line bg-white p-6">
            <span className="absolute right-5 top-4 font-display text-4xl font-semibold text-gold/30">0{i + 1}</span>
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-plum text-cream"><Icon size={22} aria-hidden /></span>
            <h3 className="mt-4 font-sans text-base font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Become a seller ---------------- */
export function BecomeSeller() {
  const perks = [
    { icon: Store, t: "Your own online shop", d: "A shop page with your story, photos and reviews." },
    { icon: Upload, t: "List in minutes", d: "Products, menus, rentals or service packages." },
    { icon: IndianRupee, t: "Paid to your bank", d: "Clear earnings, low commission, no hidden fees." },
    { icon: CalendarCheck, t: "Rentals made easy", d: "Calendar, deposits and returns handled for you." },
  ];
  return (
    <section className="container-page pt-20">
      <div className="relative overflow-hidden rounded-[2rem] bg-plum px-6 py-12 text-cream sm:px-12 lg:py-16">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-pink/25 blur-3xl" />
        <div className="relative grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">For women entrepreneurs</p>
            <h2 className="mt-3 text-4xl font-semibold text-cream">Turn your talent into a <span className="italic text-gold">business</span></h2>
            <p className="mt-4 text-cream/80">Whether you cook, craft, design or own a beautiful wardrobe — SAKHYORA brings your customers to you.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/seller/register" variant="light" size="lg">Register as a Seller <ArrowRight size={18} aria-hidden /></ButtonLink>
              <Link href="/seller/login" className="inline-flex h-12 items-center px-2 text-sm font-semibold text-cream underline-offset-4 hover:underline">Already selling? Log in</Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {perks.map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-2xl border border-white/15 bg-white/5 p-5">
                <Icon size={22} className="text-gold" aria-hidden />
                <p className="mt-3 font-semibold">{t}</p>
                <p className="mt-1 text-sm text-cream/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Testimonials ---------------- */
export function Testimonials() {
  return (
    <section className="container-page pt-20">
      <SectionHeading center eyebrow="Kind words" title="What customers say" action={<Badge tone="sample">Sample reviews — real reviews appear after launch</Badge>} />
      <div className="grid gap-5 md:grid-cols-3">
        {TESTIMONIALS.map((t) => (
          <figure key={t.name} className="card flex flex-col gap-4 p-6">
            <Quote size={26} className="text-gold" aria-hidden />
            <blockquote className="text-sm leading-relaxed text-ink/85">{t.text}</blockquote>
            <figcaption className="mt-auto flex items-center justify-between border-t border-line pt-4 text-sm">
              <span><b className="text-ink">{t.name}</b> <span className="text-muted">· {t.city}</span></span>
              <Rating value={5} />
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export { inr };
