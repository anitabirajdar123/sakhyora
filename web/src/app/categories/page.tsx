import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CATEGORIES, MODE_LABEL } from "@/lib/categories";

export const metadata: Metadata = { title: "All Categories", description: "Jewellery, homemade food, digital services, rental dresses, rental jewellery and handmade home décor." };

export default function CategoriesPage() {
  return (
    <div className="container-page py-14">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">Explore</p>
        <h1 className="text-5xl font-semibold text-plum">All Categories</h1>
        <div className="gold-rule mt-4" />
        <p className="mt-4 text-muted">Six ways to shop from women-run home businesses — buy, order fresh, book a service or rent.</p>
      </header>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.slug} href={`/category/${c.slug}`} className="group card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
              <div className={`flex items-center gap-4 bg-gradient-to-br ${c.tint} p-6`}>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white shadow-sm"><Icon size={26} className="text-plum" aria-hidden /></span>
                <div className="flex-1">
                  <p className="text-xs font-semibold uppercase tracking-widest text-pink">{MODE_LABEL[c.mode]}</p>
                  <h2 className="text-2xl font-semibold text-plum">{c.name}</h2>
                </div>
                <ArrowRight className="text-plum transition group-hover:translate-x-1" aria-hidden />
              </div>
              <div className="p-6">
                <p className="text-sm text-muted">{c.blurb}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {c.subcategories.map((s) => <li key={s} className="rounded-full bg-cream px-3 py-1 text-xs text-ink">{s}</li>)}
                </ul>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
