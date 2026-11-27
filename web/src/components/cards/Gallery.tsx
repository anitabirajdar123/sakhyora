"use client";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";

export function Gallery({ urls, title, tint, Icon }: { urls: string[]; title: string; tint: string; Icon?: LucideIcon }) {
  const [i, setI] = useState(0);
  if (!urls.length) {
    return <div className={`grid aspect-square place-items-center rounded-3xl bg-gradient-to-br ${tint}`}>{Icon && <Icon size={90} strokeWidth={1} className="text-plum/50" aria-hidden />}</div>;
  }
  return (
    <div className="space-y-3">
      <div className="aspect-square overflow-hidden rounded-3xl border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urls[i]} alt={`${title} — photo ${i + 1}`} className="h-full w-full object-cover" />
      </div>
      {urls.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {urls.map((u, n) => (
            <button key={u} type="button" onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${n === i ? "border-plum" : "border-transparent opacity-80 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
