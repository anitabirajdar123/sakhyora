"use client";
import { useState, useTransition } from "react";
import { CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { saveSellerDocumentAction } from "@/app/seller/actions";

const MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/** Private document upload (ID proof, FSSAI certificate). Only the seller and admins can open it. */
export function DocumentUpload({ sellerId, kind, label, hint, uploadedAt }:
  { sellerId: string; kind: "id_proof" | "fssai" | "other"; label: string; hint: string; uploadedAt?: string | null }) {
  const [busy, start] = useTransition();
  const [done, setDone] = useState(uploadedAt ?? null);
  const [err, setErr] = useState<string | null>(null);

  const upload = (file: File) => {
    setErr(null);
    if (!TYPES.includes(file.type)) return setErr("Upload a photo (JPG, PNG, WebP) or a PDF.");
    if (file.size > MAX) return setErr("The file is bigger than 5 MB.");
    start(async () => {
      const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
      const path = `${sellerId}/${kind}-${Date.now()}.${ext}`;
      const up = await createClient().storage.from("seller-docs").upload(path, file, { contentType: file.type });
      if (up.error) return setErr("Upload failed. Please try again.");
      const res = await saveSellerDocumentAction(kind, path);
      if (res.error) setErr(res.error); else setDone(new Date().toISOString());
    });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4">
      <div>
        <p className="flex items-center gap-2 font-semibold text-ink">{done && <CheckCircle2 size={17} className="text-[#1e6b3a]" aria-hidden />}{label}</p>
        <p className="text-xs text-muted">{done ? `Uploaded ${new Date(done).toLocaleDateString("en-IN")}. Upload again to replace.` : hint}</p>
        {err && <p className="mt-1 text-sm text-pink">{err}</p>}
      </div>
      <label className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-plum/30 px-4 text-sm font-semibold text-plum hover:bg-plum/5 ${busy ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileUp size={16} aria-hidden />} {busy ? "Uploading…" : done ? "Replace" : "Upload"}
        <input type="file" accept={TYPES.join(",")} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      </label>
    </div>
  );
}
