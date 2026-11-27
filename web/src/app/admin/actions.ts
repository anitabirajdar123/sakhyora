"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { productPayload } from "@/lib/product-payload";
import type { FormState } from "@/lib/validation";

type Result = { error?: string };
const clean = (m: string) => m.replace(/^.*?:\s*/, "");
const done = (error: { message: string } | null, ...paths: string[]): Result => {
  paths.forEach((p) => revalidatePath(p));
  revalidatePath("/admin", "layout");
  return error ? { error: clean(error.message) } : {};
};

/* ---------- Sellers ---------- */
export async function reviewSellerAction(sellerId: string, status: "approved" | "rejected" | "suspended", note: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_seller_status", { p_seller: sellerId, p_status: status, p_note: note || null });
  return done(error, "/shop", "/");
}

/** A 5-minute link to view a private seller document. */
export async function documentLinkAction(path: string): Promise<{ url?: string; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("seller-docs").createSignedUrl(path, 300);
  return error ? { error: clean(error.message) } : { url: data.signedUrl };
}

/* ---------- Products ---------- */
export async function reviewProductAction(productId: string, status: "live" | "rejected" | "hidden", note: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_product_status", { p_id: productId, p_status: status, p_note: note || null });
  return done(error, "/shop", "/");
}

export async function setFeaturedAction(productId: string, featured: boolean): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_featured", { p_id: productId, p_featured: featured });
  return done(error, "/");
}

export async function adminUpdateProductAction(productId: string, p: { title: string; description: string; price: number; mrp: number | null; stock: number }): Promise<Result> {
  if (p.title.trim().length < 3) return { error: "Title is too short." };
  if (p.description.trim().length < 20) return { error: "Description needs at least 20 characters." };
  if (!(p.price >= 1)) return { error: "Enter a price." };
  if (p.mrp != null && p.mrp < p.price) return { error: "MRP must be at least the price." };
  if (!(p.stock >= 0)) return { error: "Stock cannot be negative." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_product", { p_id: productId, p: {
    title: p.title, description: p.description, price_paise: Math.round(p.price * 100),
    mrp_paise: p.mrp == null ? "" : Math.round(p.mrp * 100), stock: Math.round(p.stock) } });
  return done(error, `/product/${productId}`, "/shop");
}

export async function adminRemoveImageAction(imageId: number, productId: string): Promise<Result> {
  const supabase = await createClient();
  const { data: path, error } = await supabase.rpc("admin_remove_product_image", { p_image: imageId });
  if (path) await supabase.storage.from("product-images").remove([path as string]);
  return done(error, `/admin/products/${productId}`, `/product/${productId}`);
}

/** Admin adds a product to an approved shop, or edits any product. "publish" makes it live at once. */
export async function adminSaveProductAction(productId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const publish = fd.get("intent") === "publish";
  const sellerId = String(fd.get("seller_id") ?? "");
  fd.delete("intent"); fd.delete("seller_id");
  const kept = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  kept.seller_id = sellerId;
  if (!productId && !/^[0-9a-f-]{36}$/.test(sellerId)) return { ok: false, errors: { seller_id: "Choose the shop this product belongs to" }, values: kept };
  const built = productPayload(fd);
  if (!built.ok) return { ok: false, errors: built.errors, values: kept };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_save_product", { p_id: productId, p_seller: productId ? null : sellerId, p: built.payload, p_publish: publish });
  if (error) return { ok: false, message: clean(error.message), values: kept };
  revalidatePath("/admin", "layout");
  revalidatePath("/shop");
  if (!productId) redirect(`/admin/products/${data}?created=1`);
  revalidatePath(`/product/${productId}`);
  return { ok: true, message: publish ? "Saved and published — it is live on the shop." : "Saved.", values: kept };
}

/** The admin's upload went to storage; record it against the product. */
export async function adminAddImageAction(productId: string, path: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_add_product_image", { p_product: productId, p_path: path });
  if (error) await supabase.storage.from("product-images").remove([path]);
  return done(error, `/admin/products/${productId}`, `/product/${productId}`);
}

/* ---------- Customers ---------- */
export async function setRoleAction(userId: string, role: "customer" | "seller" | "admin"): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_role", { p_user: userId, p_role: role });
  return done(error);
}

/* ---------- Orders ---------- */
export async function markRefundedAction(orderId: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_mark_refunded", { p_order: orderId });
  return done(error, `/orders/${orderId}`);
}

/* ---------- Discounts ---------- */
export interface CouponInput {
  code: string; description: string; kind: "percent" | "flat"; value: number; min_order: number | null; max_discount: number | null;
  starts_at: string; ends_at: string; usage_limit: number | null; per_user_limit: number; active: boolean;
}
export async function saveCouponAction(c: CouponInput): Promise<Result> {
  const code = c.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return { error: "Code: 3–20 capital letters or numbers." };
  if (!(c.value > 0)) return { error: "Enter the discount value." };
  if (c.kind === "percent" && c.value > 90) return { error: "Percent discount can be at most 90%." };
  const paise = (v: number | null) => (v == null || Number.isNaN(v) ? "" : String(Math.round(v * 100)));
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_save_coupon", { p: {
    code, description: c.description, kind: c.kind, value: c.kind === "percent" ? Math.round(c.value) : Math.round(c.value * 100),
    min_order_paise: paise(c.min_order), max_discount_paise: paise(c.max_discount),
    starts_at: c.starts_at ? new Date(c.starts_at).toISOString() : "", ends_at: c.ends_at ? new Date(c.ends_at).toISOString() : "",
    usage_limit: c.usage_limit ?? "", per_user_limit: c.per_user_limit || 1, active: c.active } });
  return done(error, "/admin/discounts");
}

/* ---------- Feedback ---------- */
export async function setReviewStatusAction(id: number, status: "visible" | "hidden"): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_review_status", { p_id: id, p_status: status });
  return done(error, "/admin/feedback");
}
export async function updateMessageAction(id: number, status: "new" | "in_progress" | "closed", note: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_message", { p_id: id, p_status: status, p_note: note || null });
  return done(error, "/admin/feedback");
}

/* ---------- Content & settings ---------- */
export async function updateSettingsAction(p: Record<string, string | number | boolean | null>): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_settings", { p });
  revalidatePath("/", "layout");
  return error ? { error: clean(error.message) } : {};
}
