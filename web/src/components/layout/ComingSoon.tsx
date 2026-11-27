import { ArrowLeft, Hammer } from "lucide-react";
import { ButtonLink } from "@/components/ui/primitives";

/** Honest placeholder for pages built in a later phase, so no link in the site is dead. */
export function ComingSoon({ title, phase, text }: { title: string; phase: string; text: string }) {
  return (
    <section className="container-page py-20">
      <div className="mx-auto max-w-xl rounded-[2rem] border border-line bg-white p-10 text-center shadow-[var(--shadow-card)]">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold-soft"><Hammer size={24} className="text-plum" aria-hidden /></span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-pink">{phase}</p>
        <h1 className="mt-2 text-3xl font-semibold text-plum">{title}</h1>
        <div className="gold-rule mx-auto mt-3" />
        <p className="mt-4 text-muted">{text}</p>
        <ButtonLink href="/" variant="outline" className="mt-8"><ArrowLeft size={16} aria-hidden /> Back to home</ButtonLink>
      </div>
    </section>
  );
}
