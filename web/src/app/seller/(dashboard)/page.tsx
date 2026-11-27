import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Package, PlusCircle, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/session";
import { DocumentUpload } from "@/components/seller/DocumentUpload";
import { FormAlert } from "@/components/ui/form";
import { ButtonLink } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Seller dashboard", robots: { index: false } };

export default async function SellerDashboard({ searchParams }: { searchParams: Promise<{ applied?: string }> }) {
  const seller = await requireSeller();
  const supabase = await createClient();
  const [{ data: products }, { data: docs }] = await Promise.all([
    supabase.from("products").select("status, stock").eq("seller_id", seller.id),
    supabase.from("seller_documents").select("kind, uploaded_at").eq("seller_id", seller.id),
  ]);
  const list = products ?? [];
  const count = (s: string) => list.filter((p) => p.status === s).length;
  const doc = (k: string) => docs?.find((d) => d.kind === k)?.uploaded_at ?? null;
  const sp = await searchParams;
  const needsFssai = seller.categories.includes("homemade-food");

  const banner = {
    pending: { icon: Clock, tone: "border-gold bg-gold-soft/50 text-[#6b5210]", title: "Your application is being reviewed",
      text: "We usually reply within 1–2 working days. Meanwhile, upload your documents and prepare your products — they go live once your shop is approved." },
    approved: { icon: CheckCircle2, tone: "border-[#bfe3c9] bg-[#ecf7ef] text-[#1e6b3a]", title: "Your shop is live",
      text: "Add products and they appear in the marketplace after a quick review." },
    rejected: { icon: AlertTriangle, tone: "border-pink/40 bg-pink-soft text-[#a3123f]", title: "Your application needs changes",
      text: seller.review_note ? `Our team says: “${seller.review_note}”. Update your shop details and it will be reviewed again.` : "Update your shop details and it will be reviewed again." },
    suspended: { icon: ShieldAlert, tone: "border-pink/40 bg-pink-soft text-[#a3123f]", title: "Your shop is suspended",
      text: `${seller.review_note ?? ""} Your products are hidden. Please contact us.` },
  }[seller.status];
  const B = banner.icon;

  return (
    <div className="space-y-8">
      {sp.applied && <FormAlert ok message="Thank you! Your shop details are saved." />}
      <div className={`flex gap-4 rounded-2xl border p-5 ${banner.tone}`}>
        <B className="mt-0.5 shrink-0" aria-hidden />
        <div><p className="font-semibold">{banner.title}</p><p className="mt-1 text-sm opacity-90">{banner.text}</p>
          {seller.status === "rejected" && <Link href="/seller/shop" className="mt-2 inline-block text-sm font-semibold underline">Update shop details</Link>}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Live", count("live"), "text-[#1e6b3a]"], ["In review", count("pending"), "text-[#7a5d0f]"], ["Drafts", count("draft"), "text-plum"],
          ["Out of stock", list.filter((p) => p.status === "live" && p.stock === 0).length, "text-pink"]].map(([l, n, c]) => (
          <div key={l as string} className="card p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted">{l}</p><p className={`mt-1 text-3xl font-bold ${c}`}>{n}</p></div>
        ))}
      </div>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-2xl font-semibold text-plum">Products</h2><p className="text-sm text-muted">{list.length ? `${list.length} in your shop` : "You have not added any products yet."}</p></div>
          <div className="flex gap-2">
            <ButtonLink href="/seller/products" variant="outline" size="sm"><Package size={15} aria-hidden /> Manage</ButtonLink>
            <ButtonLink href="/seller/products/new" size="sm"><PlusCircle size={15} aria-hidden /> Add product</ButtonLink>
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-6">
        <h2 className="text-2xl font-semibold text-plum">Verification documents</h2>
        <p className="text-sm text-muted">Private — seen only by you and the SAKHYORA team. Needed before your shop is approved.</p>
        <DocumentUpload sellerId={seller.id} kind="id_proof" label="Identity proof" hint="Aadhaar, PAN, voter ID or passport (photo or PDF, max 5 MB)" uploadedAt={doc("id_proof")} />
        {needsFssai && <DocumentUpload sellerId={seller.id} kind="fssai" label="FSSAI certificate" hint="Your FSSAI registration certificate" uploadedAt={doc("fssai")} />}
      </section>
    </div>
  );
}
