import type { Metadata } from "next";
import { ArrowRight, Download } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { Badge, Button, Rating, SectionHeading, inr } from "@/components/ui/primitives";
import { CategoryCard, ProductCard } from "@/components/cards/Cards";
import { CATEGORIES } from "@/lib/categories";
import { FEATURED, RENTALS } from "@/lib/preview-content";

export const metadata: Metadata = { title: "Design System", robots: { index: false } };

const COLOURS = [
  { name: "Royal Plum", hex: "#5A0B4F", use: "Brand, headings, primary buttons", cls: "bg-plum" },
  { name: "Grace Pink", hex: "#E91E63", use: "Highlights, eyebrows, sale accents", cls: "bg-pink" },
  { name: "Elegant Gold", hex: "#D4AF37", use: "Rules, icons, ratings, borders", cls: "bg-gold" },
  { name: "Soft Cream", hex: "#FFF8E1", use: "Section backgrounds, text on plum", cls: "bg-cream border border-line" },
  { name: "Ink", hex: "#2B1A28", use: "Body text", cls: "bg-ink" },
  { name: "Muted", hex: "#6F5F6B", use: "Secondary text", cls: "bg-muted" },
];

const ASSETS = [
  { file: "logo-full.svg", name: "Full logo (transparent)", bg: "bg-white" },
  { file: "logo-full-light.svg", name: "Full logo for dark backgrounds", bg: "bg-plum" },
  { file: "app-icon.svg", name: "Mobile app icon", bg: "bg-cream" },
  { file: "favicon.svg", name: "Website favicon", bg: "bg-cream" },
  { file: "splash.svg", name: "App splash screen", bg: "bg-cream" },
  { file: "social-avatar.svg", name: "Social media profile", bg: "bg-cream" },
];

export default function DesignSystemPage() {
  return (
    <div className="container-page space-y-20 py-14">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">Phase 1</p>
        <h1 className="text-5xl font-semibold text-plum">SAKHYORA Design System</h1>
        <div className="gold-rule mt-4" />
        <p className="mt-4 max-w-2xl text-muted">The one source for colours, type, components and brand assets. Every screen on the website and the mobile app uses these.</p>
      </header>

      <section>
        <SectionHeading title="Brand assets" subtitle="Vector files in /public/brand — sharp at any size." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ASSETS.map((a) => (
            <figure key={a.file} className="card overflow-hidden">
              <div className={`grid h-44 place-items-center p-6 ${a.bg}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/brand/${a.file}`} alt={a.name} className="max-h-full max-w-full" />
              </div>
              <figcaption className="flex items-center justify-between border-t border-line p-4 text-sm">
                <span><b className="text-ink">{a.name}</b><span className="block text-xs text-muted">{a.file}</span></span>
                <a href={`/brand/${a.file}`} download className="grid h-9 w-9 place-items-center rounded-full text-plum hover:bg-plum/5" aria-label={`Download ${a.file}`}><Download size={17} /></a>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-8 rounded-2xl bg-white p-6">
          <Logo href={null} /> <Logo href={null} tagline /> <LogoMark size={56} />
          <span className="rounded-2xl bg-plum p-4"><Logo href={null} inverted /></span>
        </div>
      </section>

      <section>
        <SectionHeading title="Colours" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLOURS.map((c) => (
            <div key={c.hex} className="card flex items-center gap-4 p-4">
              <span className={`h-16 w-16 shrink-0 rounded-xl ${c.cls}`} />
              <span><b className="block text-ink">{c.name}</b><code className="text-sm text-plum">{c.hex}</code><span className="block text-xs text-muted">{c.use}</span></span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="Typography" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card space-y-3 p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-pink">Playfair Display · logo & headings</p>
            <p className="font-display text-5xl font-semibold text-plum">Her Talent.</p>
            <p className="font-display text-3xl text-plum">Section heading</p>
            <p className="font-display text-xl italic text-plum-light">Her Business. Her World.</p>
          </div>
          <div className="card space-y-3 p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-pink">Montserrat · interface text</p>
            <p className="text-lg font-semibold">Product title — Kundan jhumka earrings</p>
            <p className="text-base">Body text for descriptions, forms and help. Easy to read on phones.</p>
            <p className="text-sm text-muted">Secondary text, captions and hints.</p>
            <p className="text-2xl font-bold text-plum">{inr(2499)} <span className="text-sm font-medium text-muted">/ 3 days</span></p>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading title="Buttons & badges" />
        <div className="card flex flex-wrap items-center gap-3 p-6">
          <Button>Primary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <span className="rounded-full bg-plum p-1"><Button variant="light">Light on plum</Button></span>
          <Button size="lg">Explore Marketplace <ArrowRight size={18} /></Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="card mt-4 flex flex-wrap items-center gap-3 p-6">
          <Badge>Handmade</Badge><Badge tone="pink">New</Badge><Badge tone="plum">Deposit ₹2,000</Badge><Badge tone="sample">Sample</Badge>
          <Rating value={4.8} count={124} />
        </div>
      </section>

      <section>
        <SectionHeading title="Cards" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => <CategoryCard key={c.slug} category={c} />)}
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <ProductCard item={FEATURED[0]} /><ProductCard item={FEATURED[1]} /><ProductCard item={RENTALS[0]} /><ProductCard item={FEATURED[3]} />
        </div>
      </section>
    </div>
  );
}
