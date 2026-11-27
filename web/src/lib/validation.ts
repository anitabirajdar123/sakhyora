import { z } from "zod";

/** One set of rules, used on the server for every form (the browser checks are only a convenience). */
const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(120);
const password = z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters")
  .regex(/[A-Za-z]/, "Add at least one letter").regex(/[0-9]/, "Add at least one number");
const name = z.string().trim().min(2, "Enter your full name").max(80, "Name is too long");
const phone = z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a 10-digit Indian mobile number");
const optional = <T extends z.ZodTypeAny>(s: T) => z.union([s, z.literal("").transform(() => undefined)]).optional();

export const registerSchema = z.object({
  full_name: name, phone, email, password,
  confirm: z.string(),
  terms: z.literal("on", { errorMap: () => ({ message: "Please accept the Terms and Privacy Policy" }) }),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(72) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

export const profileSchema = z.object({
  full_name: name,
  phone: optional(phone),
  city: optional(z.string().trim().min(2, "Enter your city").max(60)),
  pincode: optional(z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit PIN code")),
});

export const CONTACT_TOPICS = [
  { value: "customer", label: "Help with an order" },
  { value: "seller", label: "Selling on SAKHYORA" },
  { value: "rental", label: "Rentals and deposits" },
  { value: "partnership", label: "Partnership or media" },
  { value: "other", label: "Something else" },
] as const;

export const contactSchema = z.object({
  name, email,
  phone: optional(phone),
  topic: z.enum(["customer", "seller", "rental", "partnership", "other"], { errorMap: () => ({ message: "Choose a topic" }) }),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(2000, "Keep it under 2000 characters"),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
});

/** What every form action returns. */
export interface FormState {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
}

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) { const k = String(i.path[0] ?? "form"); if (!out[k]) out[k] = i.message; }
  return out;
}

/** Only allow redirects to our own pages (never to another website). */
export function safeNext(next: unknown, fallback = "/account") {
  return typeof next === "string" && /^\/(?!\/)[\w\-/?=&.]*$/.test(next) ? next : fallback;
}

/* ---------------- Phase 4: seller application ---------------- */
const CATEGORY_SLUGS = ["jewellery", "homemade-food", "digital-services", "rental-dresses", "rental-jewellery", "home-decor"] as const;

export const sellerSchema = z.object({
  shop_name: z.string().trim().min(3, "Shop name needs at least 3 characters").max(60),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and single dashes").min(3).max(60),
  tagline: optional(z.string().trim().max(120, "Keep the tagline under 120 characters")),
  story: z.string().trim().min(30, "Tell customers a little more (at least 30 characters)").max(1500),
  categories: z.array(z.enum(CATEGORY_SLUGS)).min(1, "Choose at least one category"),
  city: z.string().trim().min(2, "Enter your city").max(60),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit PIN code"),
  phone,
  whatsapp: optional(phone),
  fssai_no: optional(z.string().trim().regex(/^[0-9]{14}$/, "FSSAI number has 14 digits")),
  gstin: optional(z.string().trim().toUpperCase().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "Enter a valid 15-character GSTIN")),
  agree: z.literal("on", { errorMap: () => ({ message: "Please accept the seller terms" }) }),
}).refine((v) => !v.categories.includes("homemade-food") || !!v.fssai_no, { path: ["fssai_no"], message: "FSSAI registration is required to sell homemade food" });

/* ---------------- Phase 5: products ---------------- */
const rupee = (label: string) => z.coerce.number({ invalid_type_error: `Enter the ${label} in rupees` }).min(1, `Enter the ${label}`).max(500000, `${label} looks too high`);
const optRupee = z.union([z.literal(""), z.coerce.number().min(0).max(500000)]).optional();
const optInt = (min: number, max: number) => z.union([z.literal(""), z.coerce.number().int().min(min).max(max)]).optional();

export const productSchema = z.object({
  category_slug: z.enum(CATEGORY_SLUGS, { errorMap: () => ({ message: "Choose a category" }) }),
  subcategory: z.string().trim().max(60).optional(),
  title: z.string().trim().min(3, "Title needs at least 3 characters").max(100),
  description: z.string().trim().min(20, "Describe it in at least 20 characters").max(3000),
  price: rupee("price"),
  mrp: optRupee,
  stock: z.coerce.number().int().min(0, "Stock cannot be negative").max(100000),
  weight: z.string().trim().max(40).optional(),
  is_veg: z.enum(["", "veg", "nonveg"]).optional(),
  shelf_life_days: optInt(1, 365),
  rent_days: optInt(1, 30),
  deposit: optRupee,
  late_fee: optRupee,
  delivery_days: optInt(1, 60),
  revisions: optInt(0, 10),
  material: z.string().trim().max(80).optional(),
  care: z.string().trim().max(300).optional(),
  ships_in_days: optInt(1, 15),
  variants: z.string().max(10000).optional(),
}).refine((v) => v.mrp === undefined || v.mrp === "" || Number(v.mrp) >= v.price, { path: ["mrp"], message: "MRP must be at least the selling price" });
