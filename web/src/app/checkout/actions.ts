"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, type FormState } from "@/lib/validation";

const clean = (m: string) => m.replace(/^.*?:\s*/, "");

const addressSchema = z.object({
  name: z.string().trim().min(2, "Enter the receiver's name").max(80),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a 10-digit mobile number"),
  line1: z.string().trim().min(3, "Enter house / flat and street").max(120),
  line2: z.string().trim().max(120).optional(),
  landmark: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2, "Enter the city").max(60),
  state: z.string().trim().min(2, "Choose the state").max(40),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit PIN code"),
});

export async function saveAddressAction(_: FormState, fd: FormData): Promise<FormState> {
  const values = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
  const parsed = addressSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please log in again." };
  const d = parsed.data;
  const { error } = await supabase.from("addresses").insert({ ...d, line2: d.line2 || null, landmark: d.landmark || null, user_id: user.id });
  if (error) return { ok: false, message: "Could not save the address. Please check the details.", values };
  revalidatePath("/checkout");
  return { ok: true, message: "Address saved." };
}

export async function deleteAddressAction(id: string) {
  const supabase = await createClient();
  await supabase.from("addresses").delete().eq("id", id);
  revalidatePath("/checkout");
}

export interface Quote { items: number; delivery: number; discount: number; total: number; coupon_error: string | null; cod_enabled: boolean; online_enabled: boolean }

export async function quoteAction(coupon: string): Promise<Quote | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("checkout_quote", { p_coupon: coupon || null });
  return error ? { error: clean(error.message) } : (data as Quote);
}

export async function placeOrderAction(addressId: string, coupon: string, method: "cod" | "online"):
  Promise<{ checkoutId?: string; method?: string; amount?: number; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("place_order", { p_address: addressId, p_coupon: coupon || null, p_method: method });
  if (error) return { error: clean(error.message) };
  revalidatePath("/", "layout");
  return { checkoutId: data.checkout_id, method: data.method, amount: data.amount };
}

/** Creates a Razorpay order on the server (the secret never reaches the browser) and links it to the checkout. */
export async function startPaymentAction(checkoutId: string): Promise<{ key?: string; orderId?: string; amount?: number; name?: string; email?: string; phone?: string; error?: string }> {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) return { error: "Online payment is not set up yet. Please choose Cash on Delivery." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: c } = await supabase.from("checkouts").select("id, grand_total, payment_status, razorpay_order_id").eq("id", checkoutId).maybeSingle();
  if (!c || !user) return { error: "Order not found." };
  if (c.payment_status !== "pending") return { error: "This order is not waiting for payment." };
  const { data: prof } = await supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle();
  let orderId = c.razorpay_order_id as string | null;
  if (!orderId) {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64") },
      body: JSON.stringify({ amount: c.grand_total, currency: "INR", receipt: c.id.slice(0, 40) }),
      cache: "no-store",
    });
    if (!res.ok) return { error: "Could not start the payment. Please try again." };
    orderId = (await res.json()).id as string;
    const { error } = await supabase.rpc("attach_razorpay_order", { p_checkout: c.id, p_rzp_order: orderId });
    if (error) return { error: clean(error.message) };
  }
  return { key: keyId, orderId, amount: c.grand_total, name: prof?.full_name ?? "", email: user.email ?? "", phone: prof?.phone ?? "" };
}

/** The database checks Razorpay's signature with the secret key before marking anything paid. */
export async function verifyPaymentAction(checkoutId: string, rzpOrder: string, rzpPayment: string, signature: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_payment", { p_checkout: checkoutId, p_rzp_order: rzpOrder, p_rzp_payment: rzpPayment, p_signature: signature });
  revalidatePath("/orders");
  return error ? { error: clean(error.message) } : {};
}

export async function cancelUnpaidAction(checkoutId: string) {
  const supabase = await createClient();
  await supabase.rpc("cancel_unpaid_checkout", { p_checkout: checkoutId });
  revalidatePath("/orders");
}
