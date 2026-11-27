import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { CATEGORIES } from "@/lib/categories";

const SOCIAL = [
  { label: "Instagram", href: "https://instagram.com", path: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm5 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm5.25-1.25a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" },
  { label: "Facebook", href: "https://facebook.com", path: "M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8Z" },
  { label: "YouTube", href: "https://youtube.com", path: "M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.3-1.2.4-2.5.4-3.8s-.1-2.6-.4-3.8ZM10 15V9l5.2 3L10 15Z" },
  { label: "WhatsApp", href: "https://wa.me/", path: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.4 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z" },
];

export function Footer() {
  return (
    <footer className="mt-24 bg-plum text-cream/90">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo inverted tagline />
          <p className="max-w-xs text-sm text-cream/70">A marketplace where women running home businesses sell, rent and offer their services — across India.</p>
          <div className="flex gap-2">
            {SOCIAL.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-cream transition hover:bg-gold hover:text-plum">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden><path d={s.path} /></svg>
              </a>
            ))}
          </div>
        </div>
        <FooterCol title="Shop" links={CATEGORIES.map((c) => ({ href: `/category/${c.slug}`, label: c.shortName }))} />
        <FooterCol title="Sellers" links={[{ href: "/seller/register", label: "Become a Seller" }, { href: "/seller/login", label: "Seller Login" }, { href: "/about#how", label: "How it works" }]} />
        <FooterCol title="Help" links={[{ href: "/about", label: "About SAKHYORA" }, { href: "/contact", label: "Contact Us" }, { href: "/privacy", label: "Privacy Policy" }, { href: "/terms", label: "Terms & Conditions" }, { href: "/refund-policy", label: "Refund & Cancellation" }]} />
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-xs text-cream/60">© {new Date().getFullYear()} SAKHYORA. Her Talent. Her Business. Her World.</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="mb-3 font-display text-lg text-gold">{title}</p>
      <ul className="space-y-2 text-sm">
        {links.map((l) => <li key={l.href}><Link href={l.href} className="text-cream/75 transition hover:text-white">{l.label}</Link></li>)}
      </ul>
    </div>
  );
}
