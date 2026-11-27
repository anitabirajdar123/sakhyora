"use client";
import { useState, type ReactNode } from "react";

/** Product photos. `placeholder` is shown when there are none (an already-drawn icon: a server page cannot hand
 *  a component function to a client component). */
export function Gallery({ urls, title, tint, placeholder }: { urls: string[]; title: string; tint: string; placeholder?: ReactNode }) {
  const [i, setI] = useState(0);
  if (!urls.length) {
    return <div className={`grid aspect-square place-items-center rounded-3xl bg-gradient-to-br ${tint}`}>{placeholder}</div>;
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
