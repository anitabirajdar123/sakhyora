import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { categoryBySlug } from "@/lib/categories";
import { DocLink } from "@/components/admin/ReviewControls";
import { SellerStatusButtons } from "@/components/admin/PeopleTools";

export const metadata: Metadata = { title: "Admin · Sellers", robots: { index: false } };

const STATUS = ["pending", "approved", "rejected", "suspended", "all"] as const;
const LABEL: Record<string, string> = { pending: "Waiting", approved: "Live", rejected: "Needs changes", suspended: "Suspended", all: "All" };
const TONE: Record<string, string> = { pending: "bg-gold-soft text-[#7a5d0f]", approved: "bg-[#ecf7ef] text-[#1e6b3a]", rejected: "bg-pink-soft text-[#a3123f]", suspended: "bg-[#eee] text-muted" };

export default async function AdminSellers({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const current = STATUS.includes(sp.status as (typeof STATUS)[number]) ? sp.status! : "pending";
  const supabase = await createClient();
  let q = supabase.from("sellers").select("*, seller_documents(kind, path), products(count)").order("applied_at", { ascending: false }).limit(100);
  if (current !== "all") q = q.eq("status", current);
  const { data } = await q;
  const rows = (data ?? []) as Record<string, unknown>[];

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold text-plum">Sellers</h1>
      <div className="flex flex-wrap gap-2">
        {STATUS.map((s) => (
          <Link key={s} href={`/admin/sellers?status=${s}`} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${current === s ? "bg-plum text-cream" : "bg-white text-ink ring-1 ring-line hover:ring-plum"}`}>{LABEL[s]}</Link>
        ))}
      </div>
      {rows.length === 0 ? <p className="card p-8 text-center text-muted">No sellers here.</p> : (
        <ul className="space-y-4">
          {rows.map((s) => {
            const docs = s.seller_documents as { kind: string; path: string }[];
            const count = (s.products as { count: number }[])[0]?.count ?? 0;
            return (
              <li key={s.id as string} className="card space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-ink">{s.shop_name as string}
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[s.status as string]}`}>{LABEL[s.status as string]}</span></p>
                    <p className="text-sm text-muted">{(s.categories as string[]).map((c) => categoryBySlug(c)?.shortName).join(", ")} · {s.city as string} {s.pincode as string} · mobile {s.phone as string}
                      {s.fssai_no ? ` · FSSAI ${s.fssai_no}` : ""}{s.gstin ? ` · GSTIN ${s.gstin}` : ""} · {count} products</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted">
                    Applied {new Date(s.applied_at as string).toLocaleDateString("en-IN")}
                    {s.status === "approved" && <Link href={`/sellers/${s.slug}`} className="inline-flex items-center gap-1 font-semibold text-plum"><ExternalLink size={13} /> Shop</Link>}
                  </div>
                </div>
                <p className="rounded-xl bg-cream/60 p-3 text-sm text-ink/85">{s.story as string}</p>
                {s.review_note ? <p className="text-sm text-[#a3123f]">Last note: {s.review_note as string}</p> : null}
                <div className="flex flex-wrap gap-4">
                  {docs.length ? docs.map((d) => <DocLink key={d.kind} path={d.path} label={d.kind === "id_proof" ? "Identity proof" : d.kind === "fssai" ? "FSSAI certificate" : "Document"} />)
                    : <span className="text-sm text-[#7a5d0f]">No documents uploaded</span>}
                </div>
                <SellerStatusButtons id={s.id as string} status={s.status as string} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
