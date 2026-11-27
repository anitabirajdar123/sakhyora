import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";

type R = { rating: number; body: string | null; created_at: string; name: string; avg: number; total: number };

/** Reviews from customers who received the item (first names only). */
export async function ProductReviews({ productId }: { productId: string }) {
  if (!isConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("product_reviews", { p_product: productId });
  const rows = (data ?? []) as R[];
  return (
    <section className="mt-10 border-t border-line pt-8">
      <h2 className="text-2xl font-semibold text-plum">Customer reviews</h2>
      {rows.length === 0 ? <p className="mt-2 text-sm text-muted">No reviews yet. Reviews come from customers after delivery.</p> : (
        <>
          <p className="mt-2 flex items-center gap-2"><span className="text-3xl font-bold text-plum">{Number(rows[0].avg).toFixed(1)}</span>
            <span className="flex text-gold" aria-label={`${rows[0].avg} out of 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={18} className={i < Math.round(rows[0].avg) ? "fill-gold" : "text-line"} />)}</span>
            <span className="text-sm text-muted">({rows[0].total} {rows[0].total === 1 ? "review" : "reviews"})</span></p>
          <ul className="mt-5 space-y-4">
            {rows.map((r, i) => (
              <li key={i} className="rounded-xl bg-cream/50 p-4">
                <p className="flex items-center gap-2 text-sm"><span className="flex text-gold">{Array.from({ length: 5 }, (_, n) => <Star key={n} size={14} className={n < r.rating ? "fill-gold" : "text-line"} />)}</span>
                  <b className="text-ink">{r.name || "Customer"}</b><span className="text-xs text-muted">{new Date(r.created_at).toLocaleDateString("en-IN")}</span></p>
                {r.body && <p className="mt-1 text-sm text-ink/85">{r.body}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
