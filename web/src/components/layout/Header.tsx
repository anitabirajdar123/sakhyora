"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/primitives";
import { CATEGORIES } from "@/lib/categories";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/category/digital-services", label: "Services" },
  { href: "/category/rental-dresses", label: "Rent" },
  { href: "/category/home-decor", label: "Decor" },
  { href: "/about", label: "About" },
];

function SearchBox({ id }: { id: string }) {
  return (
    <form action="/shop" role="search" className="relative w-full">
      <label htmlFor={id} className="sr-only">Search SAKHYORA</label>
      <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input id={id} name="q" type="search" placeholder="Search jewellery, ladoo, lehenga…"
        className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-muted/80 focus:border-plum focus:ring-2 focus:ring-plum/15" />
    </form>
  );
}

export function Header({ account, cartCount = 0, role, announcement }: { account?: string | null; cartCount?: number; role?: string | null; announcement?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-ivory/90 backdrop-blur">
      {announcement && (
        <div className="bg-plum text-center text-xs font-medium text-cream">
          <p className="container-page py-1.5">{announcement}</p>
        </div>
      )}
      <div className="container-page flex h-[72px] items-center gap-4 lg:gap-8">
        <button className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-plum lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
          <Menu size={22} />
        </button>
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="text-sm font-medium text-ink/80 transition hover:text-plum">{n.label}</Link>)}
        </nav>
        <div className="ml-auto hidden max-w-sm flex-1 md:block"><SearchBox id="search-desktop" /></div>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href={account ? "/account" : "/login"} className="hidden h-10 max-w-[10rem] items-center gap-1.5 rounded-full px-3 text-sm font-medium text-plum hover:bg-plum/5 sm:flex"><User size={18} aria-hidden /> <span className="truncate">{account ? `Hi, ${account}` : "Login"}</span></Link>
          <Link href="/cart" aria-label={cartCount ? `Cart, ${cartCount} items` : "Cart"} className="relative grid h-10 w-10 place-items-center rounded-full text-plum hover:bg-plum/5">
            <ShoppingBag size={20} />
            {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-pink px-1 text-[11px] font-bold text-white">{cartCount > 99 ? "99+" : cartCount}</span>}
          </Link>
          <span className="hidden lg:block">
            {role === "admin" ? <ButtonLink href="/admin" size="sm">Admin</ButtonLink>
              : role === "seller" ? <ButtonLink href="/seller" size="sm">Seller centre</ButtonLink>
              : <ButtonLink href="/seller/register" variant="primary" size="sm">Become a Seller</ButtonLink>}
          </span>
        </div>
      </div>
      <div className="container-page pb-3 md:hidden"><SearchBox id="search-mobile" /></div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[84%] max-w-sm flex-col gap-6 overflow-y-auto bg-ivory p-6 shadow-xl">
            <div className="flex items-center justify-between"><Logo /><button aria-label="Close menu" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full text-plum"><X size={22} /></button></div>
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium text-ink hover:bg-plum/5">{n.label}</Link>)}
            </nav>
            <div>
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-widest text-pink">Categories</p>
              {CATEGORIES.map((c) => <Link key={c.slug} href={`/category/${c.slug}`} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-ink/80 hover:bg-plum/5">{c.name}</Link>)}
            </div>
            <div className="mt-auto grid gap-2">
              <ButtonLink href="/seller/register" onClick={() => setOpen(false)}>Become a Seller</ButtonLink>
              <ButtonLink href={account ? "/account" : "/login"} variant="outline" onClick={() => setOpen(false)}>{account ? "My Account" : "Login"}</ButtonLink>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
