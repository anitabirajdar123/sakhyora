import Link from "next/link";
import { Star } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "accent" | "outline" | "ghost" | "light";
type Size = "sm" | "md" | "lg";

const VARIANT: Record<Variant, string> = {
  primary: "bg-plum text-cream hover:bg-plum-dark shadow-sm",
  accent: "bg-pink text-white hover:bg-[#d81b5a] shadow-sm",
  outline: "border border-plum/30 text-plum hover:border-plum hover:bg-plum/5",
  ghost: "text-plum hover:bg-plum/5",
  light: "bg-cream text-plum hover:bg-white",
};
const SIZE: Record<Size, string> = { sm: "h-9 px-3.5 text-sm", md: "h-11 px-5 text-sm", lg: "h-12 px-6 text-base" };
const base = "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50";

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${VARIANT[variant]} ${SIZE[size]} ${extra}`;
}

export function Button({ variant = "primary", size = "md", className = "", ...rest }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...rest} />;
}

export function ButtonLink({ variant = "primary", size = "md", className = "", ...rest }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}

export function Badge({ tone = "gold", children }: { tone?: "gold" | "pink" | "plum" | "sample"; children: ReactNode }) {
  const c = {
    gold: "bg-gold-soft text-[#7a5d0f]",
    pink: "bg-pink-soft text-[#b0154a]",
    plum: "bg-plum text-cream",
    sample: "border border-dashed border-muted/50 bg-white/80 text-muted",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${c}`}>{children}</span>;
}

export function SectionHeading({ eyebrow, title, subtitle, action, center = false }:
  { eyebrow?: string; title: ReactNode; subtitle?: string; action?: ReactNode; center?: boolean }) {
  return (
    <div className={`mb-8 flex flex-wrap items-end gap-4 ${center ? "flex-col items-center text-center" : "justify-between"}`}>
      <div className={center ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-pink">{eyebrow}</p>}
        <h2 className="text-3xl font-semibold text-plum sm:text-[2.1rem]">{title}</h2>
        <div className={`gold-rule mt-3 ${center ? "mx-auto" : ""}`} />
        {subtitle && <p className="mt-3 text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted" aria-label={`Rated ${value} out of 5${count ? ` from ${count} reviews` : ""}`}>
      <Star size={13} className="fill-gold text-gold" aria-hidden /> <b className="font-semibold text-ink">{value.toFixed(1)}</b>{count != null && <span>({count})</span>}
    </span>
  );
}

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
