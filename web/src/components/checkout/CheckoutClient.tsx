"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Banknote, CreditCard, ImageOff, Loader2, MapPin, Package, Plus, ShieldCheck, Tag, Trash2 } from "lucide-react";
import { cancelUnpaidAction, deleteAddressAction, placeOrderAction, quoteAction, saveAddressAction, startPaymentAction, verifyPaymentAction, type Quote } from "@/app/checkout/actions";
import { Field, FormAlert, SubmitButton } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/primitives";
import { rupees } from "@/lib/catalog";
import type { FormState } from "@/lib/validation";

export interface CheckoutItem { key: string; productId: string; title: string; option: string | null; qty: number; price: number; shop: string; image: string | null }

export interface Address { id: string; name: string; phone: string; line1: string; line2: string | null; landmark: string | null; city: string; state: string; pincode: string }

const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu & Kashmir", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other"];

declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void } } }

function loadRazorpay(): Promise<boolean> {
  return new Promise((ok) => {
    if (window.Razorpay) return ok(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => ok(true); s.onerror = () => ok(false);
    document.body.appendChild(s);
  });
}

function AddressForm({ onDone }: { onDone: () => void }) {
  const [s, act] = useActionState(saveAddressAction, {} as FormState);
  useEffect(() => { if (s.ok) onDone(); }, [s.ok, onDone]);
  return (
    <form action={act} className="space-y-4 rounded-2xl border border-line bg-cream/40 p-5" noValidate>
      <FormAlert ok={s.ok} message={s.ok ? undefined : s.message} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Receiver's name" name="name" defaultValue={s.values?.name} error={s.errors?.name} autoComplete="name" />
        <Field label="Mobile" name="phone" type="tel" inputMode="numeric" maxLength={10} defaultValue={s.values?.phone} error={s.errors?.phone} autoComplete="tel-national" />
      </div>
      <Field label="House / flat, street" name="line1" defaultValue={s.values?.line1} error={s.errors?.line1} autoComplete="address-line1" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Area (optional)" name="line2" defaultValue={s.values?.line2} autoComplete="address-line2" />
        <Field label="Landmark (optional)" name="landmark" defaultValue={s.values?.landmark} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="City" name="city" defaultValue={s.values?.city} error={s.errors?.city} autoComplete="address-level2" />
        <div>
          <label htmlFor="f-state" className="mb-1.5 block text-sm font-semibold text-ink">State</label>
          <select id="f-state" name="state" defaultValue={s.values?.state ?? "Maharashtra"} className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px]">
            {STATES.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <Field label="PIN code" name="pincode" inputMode="numeric" maxLength={6} defaultValue={s.values?.pincode} error={s.errors?.pincode} autoComplete="postal-code" />
      </div>
      <div className="sm:w-56"><SubmitButton pending="Saving…">Save address</SubmitButton></div>
    </form>
  );
}

export function CheckoutClient({ addresses, initialQuote, user, items }: { addresses: Address[]; initialQuote: Quote; user: { name: string }; items: CheckoutItem[] }) {
  const router = useRouter();
  const [addressId, setAddressId] = useState(addresses[0]?.id ?? "");
  const [adding, setAdding] = useState(addresses.length === 0);
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState("");
  const [quote, setQuote] = useState<Quote>(initialQuote);
  const [method, setMethod] = useState<"cod" | "online">(initialQuote.online_enabled ? "online" : "cod");
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { if (!addressId && addresses[0]) setAddressId(addresses[0].id); if (addresses.length) setAdding(false); }, [addresses, addressId]);

  const applyCoupon = (code: string) => start(async () => {
    const q = await quoteAction(code);
    if ("error" in q) { setErr(q.error); return; }
    setQuote(q); setApplied(q.coupon_error || !code ? "" : code.toUpperCase());
  });

  const payOnline = async (checkoutId: string) => {
    const s = await startPaymentAction(checkoutId);
    if (s.error || !s.orderId) { await cancelUnpaidAction(checkoutId); setErr(s.error ?? "Could not start payment."); return; }
    if (!(await loadRazorpay()) || !window.Razorpay) { await cancelUnpaidAction(checkoutId); setErr("The payment window could not load. Check your internet and try again."); return; }
    const rzp = new window.Razorpay({
      key: s.key, order_id: s.orderId, amount: s.amount, currency: "INR", name: "SAKHYORA", description: "Order payment",
      prefill: { name: s.name || user.name, email: s.email, contact: s.phone }, theme: { color: "#5A0B4F" },
      handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        const v = await verifyPaymentAction(checkoutId, r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature);
        if (v.error) setErr(`${v.error} If money was taken, contact us with your order number.`);
        else router.push(`/orders?placed=${checkoutId}`);
      },
      modal: { ondismiss: async () => { await cancelUnpaidAction(checkoutId); setErr("Payment was not completed, so the order was cancelled. Your items are back in stock — you can try again."); router.refresh(); } },
    });
    rzp.open();
  };

  const place = () => start(async () => {
    setErr(null);
    if (!addressId) { setErr("Add a delivery address first."); return; }
    const r = await placeOrderAction(addressId, applied, method);
    if (r.error || !r.checkoutId) { setErr(r.error ?? "Could not place the order."); return; }
    if (method === "cod") router.push(`/orders?placed=${r.checkoutId}`);
    else await payOnline(r.checkoutId);
  });

  const noMethod = !quote.cod_enabled && !quote.online_enabled;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-semibold text-plum"><MapPin size={20} aria-hidden /> Delivery address</h2>
          <div className="space-y-3">
            {addresses.map((a) => (
              <label key={a.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${addressId === a.id ? "border-plum bg-plum/5" : "border-line"}`}>
                <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 accent-[#5A0B4F]" />
                <span className="flex-1 text-sm"><b className="text-ink">{a.name}</b> · {a.phone}<br /><span className="text-muted">{[a.line1, a.line2, a.landmark, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ")}</span></span>
                <button type="button" aria-label="Delete address" onClick={(e) => { e.preventDefault(); start(async () => { await deleteAddressAction(a.id); if (addressId === a.id) setAddressId(""); router.refresh(); }); }}
                  className="text-muted hover:text-pink"><Trash2 size={16} /></button>
              </label>
            ))}
            {adding ? <AddressForm onDone={() => { setAdding(false); router.refresh(); }} />
              : <button type="button" onClick={() => setAdding(true)} className={buttonClass("outline", "sm")}><Plus size={15} /> Add a new address</button>}
          </div>
        </section>

        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-semibold text-plum"><Package size={20} aria-hidden /> Your items</h2>
            <Link href="/cart" className="text-sm font-semibold text-plum hover:text-pink">Change</Link>
          </div>
          <ul className="divide-y divide-line">
            {items.map((it) => (
              <li key={it.key} className="flex gap-3 py-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {it.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={it.image} alt="" className="h-full w-full object-cover" />
                    : <div className="grid h-full place-items-center text-muted"><ImageOff size={18} aria-hidden /></div>}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-2 font-semibold text-ink">{it.title}</p>
                  {it.option && <p className="text-ink/80">{it.option}</p>}
                  <p className="text-muted">Qty {it.qty} · {it.shop}</p>
                </div>
                <p className="text-sm font-semibold">{rupees(it.price * it.qty)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 text-2xl font-semibold text-plum">Payment</h2>
          {noMethod && <p className="text-sm text-pink">Checkout is closed right now. Please try again later.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {quote.online_enabled && (
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${method === "online" ? "border-plum bg-plum/5" : "border-line"}`}>
                <input type="radio" name="method" checked={method === "online"} onChange={() => setMethod("online")} className="mt-1 accent-[#5A0B4F]" />
                <span><span className="flex items-center gap-2 font-semibold"><CreditCard size={17} className="text-plum" /> Pay online</span><span className="text-xs text-muted">UPI, cards, net banking — via Razorpay</span></span>
              </label>
            )}
            {quote.cod_enabled && (
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${method === "cod" ? "border-plum bg-plum/5" : "border-line"}`}>
                <input type="radio" name="method" checked={method === "cod"} onChange={() => setMethod("cod")} className="mt-1 accent-[#5A0B4F]" />
                <span><span className="flex items-center gap-2 font-semibold"><Banknote size={17} className="text-plum" /> Cash on delivery</span><span className="text-xs text-muted">Pay when your order arrives</span></span>
              </label>
            )}
          </div>
        </section>
      </div>

      <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-32">
        <h2 className="text-2xl font-semibold text-plum">Order summary</h2>
        <div>
          <label htmlFor="coupon" className="mb-1.5 flex items-center gap-1 text-sm font-semibold"><Tag size={14} aria-hidden /> Coupon</label>
          <div className="flex gap-2">
            <input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} maxLength={20} placeholder="Enter code"
              className="h-11 flex-1 rounded-xl border border-line px-3 font-mono text-sm uppercase outline-none focus:border-plum" />
            {applied ? <button type="button" onClick={() => { setCoupon(""); applyCoupon(""); }} className={buttonClass("ghost", "sm", "h-11")}>Remove</button>
              : <button type="button" disabled={busy || coupon.length < 3} onClick={() => applyCoupon(coupon)} className={buttonClass("outline", "sm", "h-11")}>Apply</button>}
          </div>
          {quote.coupon_error && <p className="mt-1 text-xs text-pink">{quote.coupon_error}</p>}
          {applied && <p className="mt-1 text-xs text-[#1e6b3a]">{applied} applied — you save {rupees(quote.discount)}</p>}
        </div>
        <dl className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Items</dt><dd>{rupees(quote.items)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{quote.delivery ? rupees(quote.delivery) : "Free"}</dd></div>
          {quote.discount > 0 && <div className="flex justify-between text-[#1e6b3a]"><dt>Discount</dt><dd>−{rupees(quote.discount)}</dd></div>}
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>To pay</dt><dd className="text-plum">{rupees(quote.total)}</dd></div>
        </dl>
        {err && <FormAlert message={err} />}
        <button type="button" onClick={place} disabled={busy || noMethod || !addressId || quote.items === 0} className={buttonClass("primary", "lg", "w-full")}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />} {method === "online" ? `Pay ${rupees(quote.total)}` : "Place order"}
        </button>
        <p className="text-center text-xs text-muted">Prices are checked again by our server when you place the order.</p>
      </aside>
    </div>
  );
}
