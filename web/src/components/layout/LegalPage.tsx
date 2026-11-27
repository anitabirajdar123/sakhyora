import { FileWarning } from "lucide-react";
import type { ReactNode } from "react";

export interface LegalSection { heading: string; body: ReactNode }

/** Shared layout for policy pages. Shows a clear DRAFT notice until a lawyer has approved the text. */
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <div className="container-page py-14">
      <article className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">Policies</p>
        <h1 className="text-4xl font-semibold text-plum sm:text-5xl">{title}</h1>
        <div className="gold-rule mt-4" />
        <p className="mt-3 text-sm text-muted">Last updated {updated}</p>
        <div role="note" className="mt-6 flex gap-3 rounded-xl border border-gold/60 bg-gold-soft/50 p-4 text-sm text-[#6b5210]">
          <FileWarning size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span><b>Draft.</b> This text is a starting point written for the marketplace and must be reviewed by a qualified lawyer before SAKHYORA takes real orders.</span>
        </div>
        <p className="mt-8 text-ink/85">{intro}</p>
        <ol className="mt-8 space-y-8">
          {sections.map((s, i) => (
            <li key={s.heading}>
              <h2 className="text-2xl font-semibold text-plum">{i + 1}. {s.heading}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink/85 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{s.body}</div>
            </li>
          ))}
        </ol>
      </article>
    </div>
  );
}
