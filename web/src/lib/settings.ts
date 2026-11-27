import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_URL, isConfigured } from "@/lib/supabase/config";

export interface SiteSettings {
  announcement: string; hero_title: string; hero_subtitle: string; hero_image: string | null;
  contact_email: string | null; contact_phone: string | null; contact_whatsapp: string | null; contact_address: string | null;
  commission_pct: number; delivery_fee_paise: number; free_delivery_over_paise: number; cod_enabled: boolean; online_enabled: boolean;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  announcement: "Every purchase supports a woman-run home business 💛",
  hero_title: "Empowering Women Entrepreneurs",
  hero_subtitle: "Shop unique products, book services and support home businesses.",
  hero_image: null, contact_email: null, contact_phone: null, contact_whatsapp: null, contact_address: null,
  commission_pct: 10, delivery_fee_paise: 4900, free_delivery_over_paise: 99900, cod_enabled: true, online_enabled: false,
};

/** Settings edited in Admin > Content & settings (falls back to defaults if the database is not connected). */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  if (!isConfigured) return DEFAULT_SETTINGS;
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return data ? ({ ...DEFAULT_SETTINGS, ...data, commission_pct: Number(data.commission_pct) } as SiteSettings) : DEFAULT_SETTINGS;
});

export const siteAssetUrl = (path: string | null | undefined) =>
  path ? `${SUPABASE_URL}/storage/v1/object/public/site-assets/${path}` : null;

/** True when the server has Razorpay keys (online payment can actually work). */
export const razorpayReady = () => !!(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
