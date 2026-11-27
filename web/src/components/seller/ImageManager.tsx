"use client";
import { useState, useTransition } from "react";
import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { addProductImageAction, makeCoverAction, removeProductImageAction } from "@/app/seller/actions";
import { adminAddImageAction, adminRemoveImageAction } from "@/app/admin/actions";
import { productImageUrl } from "@/lib/catalog";

const MAX = 3 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Product photos: up to 6, first one is the cover. Files go straight to storage, then the server records them.
 *  sellerId is the shop that owns the product (for an admin upload too: files live in the shop's folder). */
export function ImageManager({ sellerId, productId, images, admin = false }: { sellerId: string; productId: string; images: { id: number; path: string }[]; admin?: boolean }) {
  const [busy, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const add = (files: FileList) => {
    setErr(null);
    const list = Array.from(files).slice(0, 6 - images.length);
    const bad = list.find((f) => !TYPES.includes(f.type) || f.size > MAX);
    if (bad) return setErr(`${bad.name}: use JPG, PNG or WebP under 3 MB.`);
    start(async () => {
      const supabase = createClient();
      for (const f of list) {
        const path = `${sellerId}/${productId}/${crypto.randomUUID()}.${f.type.split("/")[1].replace("jpeg", "jpg")}`;
        const up = await supabase.storage.from("product-images").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
        if (up.error) { setErr("A photo could not be uploaded. Please try again."); return; }
        const res = admin ? await adminAddImageAction(productId, path) : await addProductImageAction(productId, path);
        if (res.error) { setErr(res.error); return; }
      }
    });
  };

  const remove = (id: number) => start(async () => {
    if (!confirm("Remove this photo?")) return;
    const r = admin ? await adminRemoveImageAction(id, productId) : await removeProductImageAction(id, productId);
    if (r.error) setErr(r.error);
  });
  const cover = (id: number) => start(async () => { const r = await makeCoverAction(id, productId); if (r.error) setErr(r.error); });

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {images.map((img, i) => (
          <figure key={img.id} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-cream">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={productImageUrl(img.path)!} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
            {i === 0 ? <span className="absolute left-1.5 top-1.5 rounded-full bg-plum px-2 py-0.5 text-[10px] font-semibold text-cream">Cover</span>
              : <button type="button" onClick={() => cover(img.id)} disabled={busy} aria-label={`Make photo ${i + 1} the cover`} title="Make cover"
                  className="absolute left-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-gold shadow"><Star size={15} /></button>}
            <button type="button" onClick={() => remove(img.id)} disabled={busy} aria-label={`Remove photo ${i + 1}`}
              className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-pink shadow opacity-90 hover:opacity-100">
              <Trash2 size={15} />
            </button>
          </figure>
        ))}
        {images.length < 6 && (
          <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-plum/25 text-center text-xs font-semibold text-plum hover:border-plum hover:bg-plum/5 ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />}
            {busy ? "Uploading…" : "Add photos"}
            <input type="file" accept={TYPES.join(",")} multiple className="sr-only" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">Up to 6 photos · JPG, PNG or WebP · max 3 MB each · tap ★ to make a photo the cover · natural light and a plain background sell best.</p>
      {err && <p className="mt-1 text-sm text-pink">{err}</p>}
    </div>
  );
}
