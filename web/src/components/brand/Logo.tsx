import Link from "next/link";

/**
 * SAKHYORA logomark: a plum shopping bag with a gold handle and a pink-and-gold lotus.
 * Vector, so it stays sharp at every size. The full illustrated logo (woman with bag)
 * from the brand board is meant for marketing material; this mark is the UI version.
 */
export function LogoMark({ size = 40, inverted = false, title = "SAKHYORA" }: { size?: number; inverted?: boolean; title?: string }) {
  const bag = inverted ? "#FFF8E1" : "#5A0B4F";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title}>
      <path d="M24 25v-5a8 8 0 0 1 16 0v5" fill="none" stroke="#D4AF37" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M13.5 24h37a2 2 0 0 1 2 1.8l3.2 29.6A3.6 3.6 0 0 1 52.1 59H11.9a3.6 3.6 0 0 1-3.6-3.6l3.2-29.6a2 2 0 0 1 2-1.8Z" fill={bag} />
      <g transform="translate(32 45)">
        <path d="M0-11c4.2 4.6 4.2 10.4 0 14.5C-4.2-.5-4.2-6.4 0-11Z" fill="#E91E63" />
        <path d="M-1.5 3.2C-7.8 3.6-11.6.4-12.6-5.4-6.9-5.8-2.8-2.6-1.5 3.2Z" fill="#D4AF37" />
        <path d="M1.5 3.2C7.8 3.6 11.6.4 12.6-5.4 6.9-5.8 2.8-2.6 1.5 3.2Z" fill="#D4AF37" />
        <path d="M-9 5.5h18" stroke={inverted ? "#5A0B4F" : "#FFF8E1"} strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
      </g>
    </svg>
  );
}

/** Mark + wordmark. `tagline` adds "Her Talent. Her Business. Her World." underneath. */
export function Logo({ tagline = false, inverted = false, href = "/" }: { tagline?: boolean; inverted?: boolean; href?: string | null }) {
  const body = (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={tagline ? 48 : 38} inverted={inverted} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[1.55rem] font-semibold tracking-[0.06em] ${inverted ? "text-cream" : "text-plum"}`}>SAKHYORA</span>
        {tagline && <span className={`mt-1 font-display text-[0.72rem] italic ${inverted ? "text-gold-soft" : "text-plum-light"}`}>Her Talent. Her Business. Her World.</span>}
      </span>
    </span>
  );
  return href ? <Link href={href} aria-label="SAKHYORA home" className="shrink-0">{body}</Link> : body;
}
