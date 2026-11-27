import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/config";
import { PAGE_SIZE, type CatalogItem } from "@/lib/catalog";

export interface CatalogQuery { q?: string; category?: string; min?: number; max?: number; sort?: string; page?: number; featured?: boolean; limit?: number }

/** Live products from approved sellers. Returns [] (not an error) when the database is not connected. */
export async function searchCatalog(q: CatalogQuery): Promise<{ items: CatalogItem[]; total: number }> {
  if (!isConfigured) return { items: [], total: 0 };
  const supabase = await createClient();
  const limit = q.limit ?? PAGE_SIZE;
  const { data, error } = await supabase.rpc("catalog_search", {
    p_q: q.q || null, p_category: q.category || null,
    p_min: q.min != null ? Math.round(q.min * 100) : null, p_max: q.max != null ? Math.round(q.max * 100) : null,
    p_sort: q.sort || "new", p_limit: limit, p_offset: ((q.page ?? 1) - 1) * limit, p_featured: q.featured ?? false,
  });
  if (error || !data) return { items: [], total: 0 };
  const items = data as CatalogItem[];
  return { items, total: items[0]?.total ?? 0 };
}
