import { SUPABASE_URL } from "@/lib/supabase/config";

/** Money is stored in paise (integers) everywhere; these turn it into rupees for people. */
export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: paise % 100 ? 2 : 0 });
export const toPaise = (rupeeText: string | number | null | undefined) => {
  if (rupeeText === null || rupeeText === undefined || rupeeText === "") return null;
  const n = Number(rupeeText);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
};

/** Public URL of an image in the "product-images" bucket. */
export const productImageUrl = (path: string | null | undefined) =>
  path ? `${SUPABASE_URL}/storage/v1/object/public/product-images/${path}` : null;

/** One row of catalog_search() — what a product card needs. */
export interface CatalogItem {
  id: string; title: string; category_slug: string; subcategory: string | null;
  price_paise: number; mrp_paise: number | null; stock: number;
  rent_days: number | null; deposit_paise: number | null; delivery_days: number | null; is_veg: boolean | null;
  featured: boolean; image: string | null; shop_name: string; shop_slug: string; city: string; total: number;
}

export interface Product {
  id: string; seller_id: string; category_slug: string; subcategory: string | null; title: string; description: string;
  price_paise: number; mrp_paise: number | null; stock: number; weight: string | null; is_veg: boolean | null;
  shelf_life_days: number | null; rent_days: number | null; deposit_paise: number | null; late_fee_paise: number | null;
  delivery_days: number | null; revisions: number | null; status: "draft" | "pending" | "live" | "rejected" | "hidden";
  review_note: string | null; featured: boolean; created_at: string; updated_at: string;
  material: string | null; care: string | null; ships_in_days: number | null;
}

/** One size / colour option of a product. price_paise null = the product's price. */
export interface Variant { id: number; size: string; color: string; price_paise: number | null; stock: number; sort: number; active: boolean }

/** "Size M · Red" */
export const variantLabel = (v: { size: string; color: string }) =>
  [v.size ? `Size ${v.size}` : "", v.color].filter(Boolean).join(" · ");

export interface Seller {
  id: string; shop_name: string; slug: string; tagline: string | null; story: string; categories: string[];
  city: string; pincode: string; phone: string; whatsapp: string | null; fssai_no: string | null; gstin: string | null;
  status: "pending" | "approved" | "rejected" | "suspended"; review_note: string | null; applied_at: string;
}

export const PRODUCT_STATUS_LABEL: Record<Product["status"], string> = {
  draft: "Draft", pending: "In review", live: "Live", rejected: "Needs changes", hidden: "Hidden",
};

export const PAGE_SIZE = 12;
