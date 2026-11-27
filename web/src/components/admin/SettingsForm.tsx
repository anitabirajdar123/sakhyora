"use client";
import { useState, useTransition } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { updateSettingsAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/primitives";
import type { SiteSettings } from "@/lib/settings";

const input = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-plum";

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return <section className="card space-y-4 p-6"><div><h2 className="text-xl font-semibold text-plum">{title}</h2>{hint && <p className="text-sm text-muted">{hint}</p>}</div>{children}</section>;
}

export function SettingsForm({ initial, heroUrl, razorpayReady }: { initial: SiteSettings; heroUrl: string | null; razorpayReady: boolean }) {
  const [s, setS] = useState({
    ...initial, delivery_fee: initial.delivery_fee_paise / 100, free_over: initial.free_delivery_over_paise / 100,
  });
  const [hero, setHero] = useState<{ path: string | null; url: string | null }>({ path: initial.hero_image, url: heroUrl });
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const set = (k: string, v: unknown) => setS((x) => ({ ...x, [k]: v }));

  const uploadHero = (f: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 5 * 1024 * 1024) { setMsg({ ok: false, t: "Use a JPG, PNG or WebP under 5 MB." }); return; }
    start(async () => {
      const path = `hero/${Date.now()}.${f.type.split("/")[1].replace("jpeg", "jpg")}`;
      const sb = createClient();
      const up = await sb.storage.from("site-assets").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
      if (up.error) { setMsg({ ok: false, t: "Upload failed." }); return; }
      setHero({ path, url: sb.storage.from("site-assets").getPublicUrl(path).data.publicUrl });
      setMsg({ ok: true, t: "Image uploaded — press Save to publish it." });
    });
  };

  const save = () => start(async () => {
    const r = await updateSettingsAction({
      announcement: s.announcement, hero_title: s.hero_title, hero_subtitle: s.hero_subtitle, hero_image: hero.path ?? "",
      contact_email: s.contact_email ?? "", contact_phone: s.contact_phone ?? "", contact_whatsapp: s.contact_whatsapp ?? "", contact_address: s.contact_address ?? "",
      commission_pct: Number(s.commission_pct), delivery_fee_paise: Math.round(Number(s.delivery_fee) * 100), free_delivery_over_paise: Math.round(Number(s.free_over) * 100),
      cod_enabled: s.cod_enabled, online_enabled: s.online_enabled,
    });
    setMsg(r.error ? { ok: false, t: r.error } : { ok: true, t: "Saved. The website shows the changes now." });
  });

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Section title="Homepage" hint="The top bar and the big banner on the home page.">
        <label className="block"><span className="mb-1 block text-sm font-semibold">Announcement bar</span>
          <input className={input} maxLength={140} value={s.announcement} onChange={(e) => set("announcement", e.target.value)} placeholder="Free delivery above ₹999 this Diwali!" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="mb-1 block text-sm font-semibold">Banner heading</span><input className={input} maxLength={80} value={s.hero_title} onChange={(e) => set("hero_title", e.target.value)} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Banner text</span><input className={input} maxLength={200} value={s.hero_subtitle} onChange={(e) => set("hero_subtitle", e.target.value)} /></label>
        </div>
        <div>
          <span className="mb-2 block text-sm font-semibold">Banner photo</span>
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-32 w-52 overflow-hidden rounded-xl border border-line bg-cream">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {hero.url ? <img src={hero.url} alt="Banner" className="h-full w-full object-cover" /> : <p className="grid h-full place-items-center text-xs text-muted">Logo design shown</p>}
            </div>
            <label className={buttonClass("outline", "sm", "cursor-pointer")}><ImagePlus size={15} /> {hero.url ? "Change photo" : "Upload photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadHero(f); e.target.value = ""; }} /></label>
            {hero.url && <button type="button" onClick={() => setHero({ path: null, url: null })} className="inline-flex items-center gap-1 text-sm font-semibold text-pink"><Trash2 size={14} /> Remove</button>}
          </div>
          <p className="mt-1 text-xs text-muted">A wide photo (e.g. 1600 × 1200) of a seller at work looks best.</p>
        </div>
      </Section>

      <Section title="Contact details" hint="Shown on the Contact Us page and in the footer. Leave a box empty to hide it.">
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="mb-1 block text-sm font-semibold">Email</span><input type="email" className={input} value={s.contact_email ?? ""} onChange={(e) => set("contact_email", e.target.value)} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Phone</span><input className={input} maxLength={20} value={s.contact_phone ?? ""} onChange={(e) => set("contact_phone", e.target.value)} /></label>
          <label><span className="mb-1 block text-sm font-semibold">WhatsApp</span><input className={input} maxLength={20} value={s.contact_whatsapp ?? ""} onChange={(e) => set("contact_whatsapp", e.target.value)} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Address</span><input className={input} maxLength={200} value={s.contact_address ?? ""} onChange={(e) => set("contact_address", e.target.value)} /></label>
        </div>
      </Section>

      <Section title="Money" hint="Changes apply to new orders only.">
        <div className="grid gap-4 sm:grid-cols-3">
          <label><span className="mb-1 block text-sm font-semibold">Commission (%)</span><input type="number" min={0} max={50} step="0.5" className={input} value={s.commission_pct} onChange={(e) => set("commission_pct", e.target.value)} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Delivery fee per shop (₹)</span><input type="number" min={0} className={input} value={s.delivery_fee} onChange={(e) => set("delivery_fee", e.target.value)} /></label>
          <label><span className="mb-1 block text-sm font-semibold">Free delivery above (₹)</span><input type="number" min={0} className={input} value={s.free_over} onChange={(e) => set("free_over", e.target.value)} /></label>
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold">Payment methods at checkout</legend>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.cod_enabled} onChange={(e) => set("cod_enabled", e.target.checked)} className="h-4 w-4 accent-[#5A0B4F]" /> Cash on delivery</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.online_enabled} onChange={(e) => set("online_enabled", e.target.checked)} className="h-4 w-4 accent-[#5A0B4F]" /> Online payment (UPI, cards — Razorpay)</label>
          {!razorpayReady && <p className="rounded-xl bg-gold-soft/60 p-3 text-xs text-[#6b5210]">Razorpay keys are not set on the server yet, so online payment will not work even if ticked. See README → “Online payments”.</p>}
        </fieldset>
      </Section>

      <div className="sticky bottom-4 flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-[var(--shadow-lift)]">
        <button disabled={busy} className={buttonClass("primary", "lg")}>{busy && <Loader2 size={16} className="animate-spin" />} Save all changes</button>
        {msg && <span className={`text-sm ${msg.ok ? "text-[#1e6b3a]" : "text-pink"}`}>{msg.t}</span>}
      </div>
    </form>
  );
}
