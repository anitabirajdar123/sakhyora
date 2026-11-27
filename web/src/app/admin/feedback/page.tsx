import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { MessageControls, ReviewToggle } from "@/components/admin/FeedbackTools";

export const metadata: Metadata = { title: "Admin · Feedback", robots: { index: false } };

const TOPIC: Record<string, string> = { customer: "Order help", seller: "Selling", rental: "Rentals", partnership: "Partnership", other: "Other" };

export default async function AdminFeedback({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab === "reviews" ? "reviews" : "messages";
  const supabase = await createClient();
  const [{ data: messages }, { data: reviews }] = await Promise.all([
    supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("reviews").select("id, rating, body, status, created_at, product_id, products(title), profiles(full_name)").order("created_at", { ascending: false }).limit(100),
  ]);
  const newCount = (messages ?? []).filter((m) => m.status === "new").length;

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold text-plum">Feedback</h1>
      <div className="flex gap-2">
        <Link href="/admin/feedback" className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === "messages" ? "bg-plum text-cream" : "bg-white ring-1 ring-line"}`}>Messages {newCount ? `(${newCount} new)` : ""}</Link>
        <Link href="/admin/feedback?tab=reviews" className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === "reviews" ? "bg-plum text-cream" : "bg-white ring-1 ring-line"}`}>Product reviews</Link>
      </div>

      {tab === "messages" ? (
        !messages?.length ? <p className="card p-8 text-center text-muted">No messages yet. They arrive from the Contact Us form.</p> : (
          <ul className="space-y-4">
            {messages.map((m) => (
              <li key={m.id} className={`card space-y-3 p-5 ${m.status === "new" ? "border-l-4 border-l-pink" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{m.name} <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-xs font-semibold text-plum">{TOPIC[m.topic] ?? m.topic}</span></p>
                  <span className="text-xs text-muted">{new Date(m.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                </div>
                <p className="whitespace-pre-line text-sm text-ink/85">{m.message}</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message to SAKHYORA")}`} className="inline-flex items-center gap-1 font-semibold text-plum hover:underline"><Mail size={14} /> {m.email}</a>
                  {m.phone && <a href={`https://wa.me/91${m.phone}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-plum hover:underline"><Phone size={14} /> {m.phone} (WhatsApp)</a>}
                </div>
                <MessageControls id={m.id} status={m.status} note={m.admin_note} />
              </li>
            ))}
          </ul>
        )
      ) : (
        !reviews?.length ? <p className="card p-8 text-center text-muted">No reviews yet. Customers can review items after delivery.</p> : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className={`card flex flex-wrap items-start gap-4 p-5 ${r.status === "hidden" ? "opacity-60" : ""}`}>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-gold" aria-label={`${r.rating} stars`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={15} className={i < r.rating ? "fill-gold" : "text-line"} />)}</p>
                  <p className="mt-1 text-sm text-ink/85">{r.body || <i className="text-muted">No comment</i>}</p>
                  <p className="mt-1 text-xs text-muted">{(r.profiles as unknown as { full_name: string } | null)?.full_name} on{" "}
                    {r.product_id ? <Link href={`/product/${r.product_id}`} className="font-semibold text-plum">{(r.products as unknown as { title: string } | null)?.title}</Link> : "a removed product"} ·{" "}
                    {new Date(r.created_at).toLocaleDateString("en-IN")}{r.status === "hidden" && " · hidden"}</p>
                </div>
                <ReviewToggle id={r.id} status={r.status} />
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
