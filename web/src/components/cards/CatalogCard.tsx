import Link from "next/link";
import { MapPin } from "lucide-react";
import { categoryBySlug } from "@/lib/categories";
import { productImageUrl, rupees, type CatalogItem } from "@/lib/catalog";
import { Badge } from "@/components/ui/primitives";

/** A real product from the database (the homepage's sample cards use ProductCard instead). */
export function CatalogCard({ item }: { item: CatalogItem }) {
  const c = categoryBySlug(item.category_slug);
  const Icon = c?.icon;
  const img = productImageUrl(item.image);
  const off = item.mrp_paise && item.mrp_paise > item.price_paise ? Math.round((1 - item.price_paise / item.mrp_paise) * 100) : 0;
  return (
    <Link href={`/product/${item.id}`} className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${c?.tint ?? "from-cream to-pink-soft"}`}>
        {img
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={img} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
          : <div className="grid h-full place-items-center">{Icon && <Icon size={48} strokeWidth={1.2} className="text-plum/60" aria-hidden />}</div>}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {c?.mode === "rental" && item.deposit_paise != null && <Badge tone="plum">Deposit {rupees(item.deposit_paise)}</Badge>}
          {c?.mode === "service" && item.delivery_days && <Badge tone="gold">Delivered in {item.delivery_days} days</Badge>}
          {item.is_veg !== null && <Badge tone={item.is_veg ? "gold" : "pink"}>{item.is_veg ? "Veg" : "Non-veg"}</Badge>}
          {off >= 5 && <Badge tone="pink">{off}% off</Badge>}
        </div>
        {item.stock === 0 && <span className="absolute inset-x-0 bottom-0 bg-ink/70 py-1.5 text-center text-xs font-semibold text-white">Out of stock</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-pink">{item.subcategory || c?.shortName}</p>
        <h3 className="line-clamp-2 font-sans text-[0.95rem] font-semibold leading-snug text-ink">{item.title}</h3>
        <p className="flex items-center gap-1 text-xs text-muted"><MapPin size={12} aria-hidden /> {item.shop_name} · {item.city}</p>
        <p className="mt-auto pt-2 text-lg font-bold text-plum">
          {rupees(item.price_paise)}
          {c?.mode === "rental" && item.rent_days && <span className="text-xs font-medium text-muted"> / {item.rent_days} days</span>}
          {off > 0 && <span className="ml-2 text-sm font-normal text-muted line-through">{rupees(item.mrp_paise!)}</span>}
        </p>
      </div>
    </Link>
  );
}

export function CatalogGrid({ items }: { items: CatalogItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((i) => <CatalogCard key={i.id} item={i} />)}
    </div>
  );
}
