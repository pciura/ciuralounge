"use client";

import { useState } from "react";
import type { GarnishGuide as Guide } from "@/lib/garnish";
import { garnishArt } from "./garnish-art";

/** The looping how-to-cut drawing for a recipe's garnish, with its three steps. Several garnishes get chips. */
export function GarnishGuide({ guides, framed = true }: { guides: Guide[]; framed?: boolean }) {
  const [at, setAt] = useState(0);
  const g = guides[at] ?? guides[0];
  if (!g) return null;
  return (
    <section
      aria-label={`How to garnish: ${g.label}`}
      className={`flex flex-col gap-2.5 ${framed ? "rounded-[14px] border border-lounge-gold bg-lounge-surface px-3.5 pt-3 pb-3.5" : ""}`}
    >
      {framed ? (
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="eyebrow whitespace-nowrap">How to Garnish</h2>
          {guides.length === 1 ? <span className="truncate text-[13px] text-lounge-muted">{g.label}</span> : null}
        </div>
      ) : null}
      {guides.length > 1 ? (
        <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="Garnishes">
          {guides.map((x, i) => (
            <button
              key={`${x.kind}-${x.fruit}`}
              type="button"
              role="tab"
              aria-selected={i === at}
              onClick={() => setAt(i)}
              className={`h-8 flex-none rounded-full px-3 text-[13px] font-semibold whitespace-nowrap ${
                i === at ? "bg-lounge-gold text-lounge-bg" : "border border-lounge-line text-lounge-muted"
              }`}
            >
              {x.label}
            </button>
          ))}
        </div>
      ) : null}
      <div key={at} className="flex flex-col gap-2.5">
        <div
          className="overflow-hidden rounded-[10px] border border-lounge-line bg-lounge-bg py-1"
          // Our own drawing, built from fixed strings in garnish-art.ts (no user text).
          dangerouslySetInnerHTML={{ __html: garnishArt(g.kind, g.fruit) }}
        />
        <div className="relative h-[66px]">
          {g.steps.map((s, i) => (
            <p key={i} className={`gg-ph${i + 1} absolute inset-0 flex flex-col justify-center gap-0.5`}>
              <span className="eyebrow">Step {i + 1} of 3</span>
              <span className="text-[15px] leading-snug text-lounge-text">{s}</span>
            </p>
          ))}
        </div>
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`gg-dot${n} size-1.5 rounded-full`} />
          ))}
        </div>
      </div>
    </section>
  );
}
