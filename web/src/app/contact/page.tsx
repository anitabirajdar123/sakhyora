import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactForm } from "@/components/home/ContactForm";
import { SITE as ENV_SITE } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact Us", description: "Questions about an order, a rental or selling on SAKHYORA? We reply within one working day." };

export default async function ContactPage() {
  const st = await getSettings();
  const SITE = { ...ENV_SITE, email: st.contact_email || ENV_SITE.email, phone: st.contact_phone || ENV_SITE.phone,
    whatsapp: st.contact_whatsapp || ENV_SITE.whatsapp, address: st.contact_address || ENV_SITE.address };
  const rows = [
    SITE.email && { icon: Mail, label: "Email", value: SITE.email, href: `mailto:${SITE.email}` },
    SITE.phone && { icon: Phone, label: "Phone", value: SITE.phone, href: `tel:${SITE.phone.replace(/\s/g, "")}` },
    SITE.whatsapp && { icon: MessageCircle, label: "WhatsApp", value: SITE.whatsapp, href: `https://wa.me/${SITE.whatsapp.replace(/\D/g, "")}` },
    { icon: MapPin, label: "Based in", value: SITE.address || SITE.city },
    { icon: Clock, label: "Hours", value: SITE.hours },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[];

  return (
    <div className="container-page py-14">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">We are here to help</p>
        <h1 className="text-5xl font-semibold text-plum">Contact Us</h1>
        <div className="gold-rule mt-4" />
        <p className="mt-4 text-muted">Questions about an order, a rental deposit, or selling on SAKHYORA? Send us a message and we will reply within one working day.</p>
      </header>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-6 sm:p-8"><ContactForm /></section>
        <aside className="space-y-4">
          <div className="rounded-[1.5rem] bg-plum p-7 text-cream">
            <h2 className="text-2xl font-semibold text-cream">Reach us</h2>
            <ul className="mt-5 space-y-4">
              {rows.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10"><Icon size={18} className="text-gold" aria-hidden /></span>
                  <span><span className="block text-xs uppercase tracking-wider text-cream/60">{label}</span>
                    {href ? <a href={href} className="font-medium hover:text-gold">{value}</a> : <span className="font-medium">{value}</span>}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6 text-sm text-muted">
            <b className="block text-ink">Want to sell?</b>
            Choose <i>Selling on SAKHYORA</i> as the topic and tell us what you make — food, jewellery, décor, services or rentals.
          </div>
        </aside>
      </div>
    </div>
  );
}
