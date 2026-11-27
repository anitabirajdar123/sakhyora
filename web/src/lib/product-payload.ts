import { categoryBySlug } from "@/lib/categories";
import { fieldErrors, productSchema } from "@/lib/validation";

/** One size / colour row as the form sends it (rupees as typed). */
export interface VariantInput { size: string; color: string; price: string; stock: string }

type Result = { ok: true; payload: Record<string, unknown> } | { ok: false; errors: Record<string, string> };

/** Reads the product form (seller or admin) and builds what the database expects, or field errors. */
export function productPayload(fd: FormData): Result {
  const parsed = productSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const mode = categoryBySlug(d.category_slug)?.mode;

  const errors: Record<string, string> = {};
  if (mode === "rental") {
    if (d.rent_days === undefined || d.rent_days === "") errors.rent_days = "How many days is one rental?";
    if (d.deposit === undefined || d.deposit === "") errors.deposit = "Enter the refundable deposit";
  }
  if (mode === "service" && (d.delivery_days === undefined || d.delivery_days === "")) errors.delivery_days = "How many days to deliver?";
  if (mode === "food" && !d.is_veg) errors.is_veg = "Choose veg or non-veg";

  // Sizes / colours: only for things sold through the cart.
  let variants: { size: string; color: string; price_paise: number | null; stock: number }[] = [];
  if (mode === "product" || mode === "food") {
    let rows: VariantInput[] = [];
    try { rows = d.variants ? JSON.parse(d.variants) : []; } catch { rows = []; }
    const seen = new Set<string>();
    for (const r of rows) {
      const size = String(r.size ?? "").trim().slice(0, 30), color = String(r.color ?? "").trim().slice(0, 30);
      if (!size && !color) continue;                                   // empty rows are ignored
      const key = `${size.toLowerCase()}|${color.toLowerCase()}`;
      if (seen.has(key)) { errors.variants = `"${[size, color].filter(Boolean).join(" / ")}" is listed twice`; break; }
      seen.add(key);
      const stock = Number(r.stock || 0), price = r.price === "" || r.price == null ? null : Number(r.price);
      if (!Number.isInteger(stock) || stock < 0 || stock > 100000) { errors.variants = "Stock for each option must be a whole number, 0 or more"; break; }
      if (price !== null && (!Number.isFinite(price) || price < 1 || price > 500000)) { errors.variants = "An option's price must be between ₹1 and ₹5,00,000"; break; }
      variants.push({ size, color, price_paise: price === null ? null : Math.round(price * 100), stock });
    }
    if (variants.length > 30) errors.variants = "Up to 30 sizes / colours per product";
  } else variants = [];
  if (Object.keys(errors).length) return { ok: false, errors };

  const paise = (v: number | "" | undefined) => (v === undefined || v === "" ? "" : String(Math.round(Number(v) * 100)));
  return {
    ok: true,
    payload: {
      category_slug: d.category_slug, subcategory: d.subcategory ?? "", title: d.title, description: d.description,
      price_paise: Math.round(d.price * 100), mrp_paise: paise(d.mrp), stock: d.stock,
      weight: d.weight ?? "", is_veg: d.is_veg === "veg" ? true : d.is_veg === "nonveg" ? false : null,
      shelf_life_days: d.shelf_life_days ?? "", rent_days: d.rent_days ?? "", deposit_paise: paise(d.deposit),
      late_fee_paise: paise(d.late_fee), delivery_days: d.delivery_days ?? "", revisions: d.revisions ?? "",
      material: d.material ?? "", care: d.care ?? "", ships_in_days: d.ships_in_days ?? "",
      variants,
    },
  };
}
