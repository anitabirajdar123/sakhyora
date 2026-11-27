import type { Metadata } from "next";
import { getSettings, razorpayReady, siteAssetUrl } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const metadata: Metadata = { title: "Admin · Content & settings", robots: { index: false } };

export default async function AdminContent() {
  const s = await getSettings();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold text-plum">Content & settings</h1>
        <p className="mt-1 text-sm text-muted">Edit what customers see and how money works — no code needed.</p>
      </div>
      <SettingsForm initial={s} heroUrl={siteAssetUrl(s.hero_image)} razorpayReady={razorpayReady()} />
    </div>
  );
}
