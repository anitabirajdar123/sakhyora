import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/session";
import { categoryBySlug } from "@/lib/categories";
import { productImageUrl, rupees } from "@/lib/catalog";
import { DocLink, FeatureToggle, ReviewControls } from "@/components/admin/ReviewControls";

export const metadata: Metadata = { title: "Admin · Approvals", robots: { index: false } };

export const dynamic = "force-dynamic";

/** Approval queue — the first part of the admin dashboard (the full dashboard is Phase 9). */
export default async function AdminPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: sellers }, { data: products }, { data: live }, { count: sellerCount }] = await Promise.all([
    supabase.from("sellers").select("*, seller_documents(kind, path)").in("status", ["pending"]).order("applied_at"),
    supabase.from("products").select("id, title, category_slug, price_paise, description, status, seller_id, sellers(shop_name, status), product_images(path, sort)")
      .eq("status", "pending").order("updated_at"),
    supabase.from("products").select("id, title, featured, price_paise, sellers(shop_name)").eq("status", "live").order("created_at", { ascending: false }).limit(30),
    supabase.from("sellers").select("id", { count: "exact", head: true }).eq("status", "approved"),
  ]);

  return (
    <div className="container-page space-y-10 py-10">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink">Admin</p>
        <h1 className="text-4xl font-semibold text-plum">Approvals</h1>
        <p className="mt-1 text-sm text-muted">{sellerCount ?? 0} approved shops · {sellers?.length ?? 0} shops and {products?.length ?? 0} products waiting</p>
      </header>

      <section>
        <h2 className="mb-4 text-2xl font-semibold text-plum">Seller applications</h2>
        {!sellers?.length ? <p className="card p-6 text-sm text-muted">No applications waiting.</p> : (
          <ul className="space-y-4">
            {sellers.map((s) => (
              <li key={s.id} className="card space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-ink">{s.shop_name} <span className="text-sm font-normal text-muted">· {s.city} {s.pincode}</span></p>
                    <p className="text-sm text-muted">{(s.categories as string[]).map((c) => categoryBySlug(c)?.shortName).join(", ")} · mobile {s.phone}{s.fssai_no ? ` · FSSAI ${s.fssai_no}` : ""}{s.gstin ? ` · GSTIN ${s.gstin}` : ""}</p>
                  </div>
                  <span className="text-xs text-muted">Applied {new Date(s.applied_at).toLocaleDateString("en-IN")}</span>
                </div>
                <p className="rounded-xl bg-cream/60 p-3 text-sm text-ink/85">{s.story}</p>
                <div className="flex flex-wrap gap-4">
                  {(s.seller_documents as { kind: string; path: string }[]).length
                    ? (s.seller_documents as { kind: string; path: string }[]).map((d) => <DocLink key={d.kind} path={d.path} label={d.kind === "id_proof" ? "Identity proof" : d.kind === "fssai" ? "FSSAI certificate" : "Document"} />)
                    : <span className="text-sm text-[#7a5d0f]">No documents uploaded yet</span>}
                </div>
                <ReviewControls kind="seller" id={s.id} approveLabel="Approve shop" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold text-plum">Products waiting for review</h2>
        {!products?.length ? <p className="card p-6 text-sm text-muted">No products waiting.</p> : (
          <ul className="space-y-4">
            {products.map((p) => {
              const imgs = [...((p.product_images as { path: string; sort: number }[]) ?? [])].sort((a, b) => a.sort - b.sort);
              const seller = p.sellers as unknown as { shop_name: string; status: string } | null;
              return (
                <li key={p.id} className="card flex flex-wrap gap-4 p-5">
                  <div className="flex gap-2">
                    {imgs.slice(0, 3).map((i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i.path} src={productImageUrl(i.path)!} alt="" className="h-20 w-20 rounded-xl object-cover" />
                    ))}
                    {!imgs.length && <div className="grid h-20 w-20 place-items-center rounded-xl bg-cream text-xs text-muted">No photo</div>}
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <Link href={`/product/${p.id}`} className="font-semibold text-ink hover:text-plum">{p.title}</Link>
                    <p className="text-sm text-muted">{categoryBySlug(p.category_slug)?.shortName} · {rupees(p.price_paise)} · {seller?.shop_name}{seller?.status !== "approved" && <span className="text-[#7a5d0f]"> (shop not approved yet)</span>}</p>
                    <p className="line-clamp-2 text-sm text-ink/80">{p.description}</p>
                    <ReviewControls kind="product" id={p.id} approveLabel="Publish" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-2xl font-semibold text-plum">Featured on the homepage</h2>
        <p className="mb-4 text-sm text-muted">Star a live product to show it in “Featured products”.</p>
        {!live?.length ? <p className="card p-6 text-sm text-muted">No live products yet.</p> : (
          <ul className="card divide-y divide-line px-5">
            {live.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <FeatureToggle id={p.id} featured={p.featured} />
                <Link href={`/product/${p.id}`} className="min-w-0 flex-1 truncate font-medium text-ink hover:text-plum">{p.title}</Link>
                <span className="text-sm text-muted">{(p.sellers as unknown as { shop_name: string } | null)?.shop_name}</span>
                <span className="font-semibold text-plum">{rupees(p.price_paise)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
