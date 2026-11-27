import Link from "next/link";
import { ArrowRight, Heart, MapPin } from "lucide-react";
import { categoryBySlug, type Category } from "@/lib/categories";
import type { PreviewProduct } from "@/lib/preview-content";
import { Badge, Rating, inr } from "@/components/ui/primitives";

/** Placeholder artwork until sellers upload real photos: brand tint + the category's icon. */
function ProductArt({ categorySlug }: { categorySlug: string }) {
  const c = categoryBySlug(categorySlug);
  const Icon = c?.icon;
  return (
    <div className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br ${c?.tint ?? "from-cream to-pink-soft"}`}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/40" />
      <div className="absolute -bottom-8 -left-4 h-28 w-28 rounded-full bg-white/30" />
      {Icon && <Icon size={52} strokeWidth={1.2} className="relative text-plum/70" aria-hidden />}
    </div>
  );
}

export function CategoryCard({ category }: { category: Category }) {
  const Icon = category.icon;
  return (
    <Link href={`/category/${category.slug}`}
      className="group card flex flex-col items-center gap-3 p-5 text-center transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <span className={`grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br ${category.tint} ring-1 ring-gold/40 transition group-hover:ring-gold`}>
        <Icon size={28} strokeWidth={1.6} className="text-plum" aria-hidden />
      </span>
      <span className="text-sm font-semibold text-ink">{category.shortName}</span>
      <span className="hidden text-xs text-muted sm:block">{category.subcategories.slice(0, 2).join(" · ")}</span>
    </Link>
  );
}

export function ProductCard({ item, sample = true }: { item: PreviewProduct; sample?: boolean }) {
  const c = categoryBySlug(item.category);
  const isRental = c?.mode === "rental";
  return (
    <article className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <div className="relative">
        <ProductArt categorySlug={item.category} />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {item.badge && <Badge tone={isRental ? "plum" : "gold"}>{item.badge}</Badge>}
          {sample && <Badge tone="sample">Sample</Badge>}
        </div>
        <button type="button" aria-label={`Save ${item.title} to wishlist`}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-plum shadow-sm transition hover:text-pink">
          <Heart size={17} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-pink">{c?.shortName}</p>
        <h3 className="line-clamp-2 font-sans text-[0.95rem] font-semibold leading-snug text-ink">{item.title}</h3>
        <p className="flex items-center gap-1 text-xs text-muted"><MapPin size={12} aria-hidden /> {item.seller} · {item.city}</p>
        <div className="mt-auto flex items-end justify-between pt-2">
          <p className="text-lg font-bold text-plum">{inr(item.price)}{item.unit && <span className="text-xs font-medium text-muted"> / {item.unit}</span>}</p>
          <Rating value={item.rating} count={item.reviews} />
        </div>
      </div>
    </article>
  );
}

export function ViewAll({ href, label = "View all" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-plum hover:text-pink">
      {label} <ArrowRight size={16} aria-hidden />
    </Link>
  );
}
