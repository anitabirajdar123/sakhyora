"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";
import { fieldErrors, sellerSchema, type FormState } from "@/lib/validation";
import { productPayload } from "@/lib/product-payload";

const NOT_READY: FormState = { ok: false, message: "The database is not connected yet (README → Connect Supabase)." };
const clean = (msg: string) => msg.replace(/^.*?:\s*/, "").replace(/\.$/, "") + ".";

function formValues(fd: FormData) {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && k !== "categories") out[k] = v;
  out.categories = fd.getAll("categories").join(",");
  return out;
}

/* ---------------- Phase 4: apply / update shop ---------------- */
export async function sellerApplyAction(_: FormState, fd: FormData): Promise<FormState> {
  const kept = formValues(fd);
  if (!isConfigured) return { ...NOT_READY, values: kept };
  const parsed = sellerSchema.safeParse({ ...Object.fromEntries(fd), categories: fd.getAll("categories") });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values: kept };
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("seller_apply", {
    p_shop_name: d.shop_name, p_slug: d.slug, p_tagline: d.tagline ?? "", p_story: d.story, p_categories: d.categories,
    p_city: d.city, p_pincode: d.pincode, p_phone: d.phone, p_whatsapp: d.whatsapp ?? "", p_fssai: d.fssai_no ?? "", p_gstin: d.gstin ?? "",
  });
  if (error) {
    const m = clean(error.message);
    return { ok: false, values: kept, ...(/shop address/i.test(m) ? { errors: { slug: m } } : { message: /log in/i.test(m) ? "Please log in first." : m }) };
  }
  revalidatePath("/seller");
  redirect("/seller?applied=1");
}

export async function saveSellerDocumentAction(kind: "id_proof" | "fssai" | "other", path: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("seller_save_document", { p_kind: kind, p_path: path });
  if (error) return { error: clean(error.message) };
  revalidatePath("/seller");
  return {};
}

/* ---------------- Phase 5: products ---------------- */
export async function saveProductAction(productId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const submit = fd.get("intent") === "submit";
  fd.delete("intent");
  const kept = formValues(fd);
  if (!isConfigured) return { ...NOT_READY, values: kept };
  const built = productPayload(fd);
  if (!built.ok) return { ok: false, errors: built.errors, values: kept };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("seller_save_product", { p_id: productId, p: built.payload, p_submit: submit });
  if (error) return { ok: false, message: clean(error.message), values: kept };
  revalidatePath("/seller/products");
  if (productId) revalidatePath(`/product/${productId}`);
  if (!productId) redirect(`/seller/products/${data}?created=1`);
  return { ok: true, message: submit ? "Sent for review. It goes live once approved (usually within a day)." : "Saved as a draft.", values: kept };
}

/** Seller or admin: show this photo first (the cover). */
export async function makeCoverAction(imageId: number, productId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("product_image_make_cover", { p_image: imageId });
  if (error) return { error: clean(error.message) };
  revalidatePath(`/seller/products/${productId}`);
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath(`/product/${productId}`);
  return {};
}

export async function addProductImageAction(productId: string, path: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("seller_add_product_image", { p_product: productId, p_path: path });
  if (error) {
    await supabase.storage.from("product-images").remove([path]);
    return { error: clean(error.message) };
  }
  revalidatePath(`/seller/products/${productId}`);
  return {};
}

export async function removeProductImageAction(imageId: number, productId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: path, error } = await supabase.rpc("seller_remove_product_image", { p_image: imageId });
  if (error) return { error: clean(error.message) };
  if (path) await supabase.storage.from("product-images").remove([path as string]);
  revalidatePath(`/seller/products/${productId}`);
  return {};
}

export async function setVisibilityAction(productId: string, visible: boolean) {
  const supabase = await createClient();
  await supabase.rpc("seller_set_product_visibility", { p_id: productId, p_visible: visible });
  revalidatePath("/seller/products");
}

export async function deleteProductAction(productId: string) {
  const supabase = await createClient();
  const { data: paths } = await supabase.rpc("seller_delete_product", { p_id: productId });
  if (Array.isArray(paths) && paths.length) await supabase.storage.from("product-images").remove(paths as string[]);
  revalidatePath("/seller/products");
  redirect("/seller/products?deleted=1");
}
