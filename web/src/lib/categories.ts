import { Gem, UtensilsCrossed, MonitorPlay, Shirt, Crown, Home, type LucideIcon } from "lucide-react";

/**
 * How a category sells. This drives the whole checkout later:
 * product = cart & delivery, food = cart with date/slot and delivery area,
 * service = booking a package, rental = date range + refundable deposit.
 */
export type SellingMode = "product" | "food" | "service" | "rental";

export interface Category {
  slug: string;
  name: string;
  shortName: string;
  mode: SellingMode;
  icon: LucideIcon;
  blurb: string;
  subcategories: string[];
  /** Soft background tint for cards and placeholders (brand-derived). */
  tint: string;
}

export const CATEGORIES: Category[] = [
  {
    slug: "jewellery", name: "Jewellery & Accessories", shortName: "Jewellery", mode: "product", icon: Gem,
    blurb: "Handmade, artificial and bridal pieces made by women artisans.",
    subcategories: ["Artificial jewellery", "Handmade jewellery", "Bridal jewellery", "Earrings", "Necklaces", "Bangles"],
    tint: "from-[#fdf3dc] to-[#f6ecc9]",
  },
  {
    slug: "homemade-food", name: "Homemade Food", shortName: "Homemade Food", mode: "food", icon: UtensilsCrossed,
    blurb: "Fresh from home kitchens — snacks, pickles, sweets and masalas.",
    subcategories: ["Ladoo, chakli & namkeen", "Pickles & papad", "Cakes & chocolates", "Homemade masalas"],
    tint: "from-[#fff1e6] to-[#fde4ec]",
  },
  {
    slug: "digital-services", name: "Digital Media Services", shortName: "Digital Services", mode: "service", icon: MonitorPlay,
    blurb: "Posts, reels, invitations and product photos for your business.",
    subcategories: ["Instagram post creation", "Reel & video editing", "Poster & invitation design", "Social media management", "Product photography"],
    tint: "from-[#f3e8f7] to-[#fde4ec]",
  },
  {
    slug: "rental-dresses", name: "Rental Dresses", shortName: "Rental Dresses", mode: "rental", icon: Shirt,
    blurb: "Wear the lehenga of your dreams for the day — and return it after.",
    subcategories: ["Bridal lehenga", "Sarees", "Party wear", "Traditional dresses", "Kids' festive dresses"],
    tint: "from-[#fde4ec] to-[#f9d2e0]",
  },
  {
    slug: "rental-jewellery", name: "Rental Jewellery", shortName: "Rental Jewellery", mode: "rental", icon: Crown,
    blurb: "Bridal and temple sets for weddings and functions, on rent.",
    subcategories: ["Bridal jewellery sets", "Temple jewellery", "Traditional necklaces", "Wedding accessories"],
    tint: "from-[#f6ecc9] to-[#efe0b0]",
  },
  {
    slug: "home-decor", name: "Handmade Home Decor", shortName: "Home Decor", mode: "product", icon: Home,
    blurb: "Torans, resin art, candles and festive décor, made by hand.",
    subcategories: ["Wall hangings", "Handmade torans", "Resin art", "Handmade candles", "Festival decorations"],
    tint: "from-[#eef5ea] to-[#fdf3dc]",
  },
];

export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);

export const MODE_LABEL: Record<SellingMode, string> = {
  product: "Buy", food: "Order fresh", service: "Book a service", rental: "Rent",
};
