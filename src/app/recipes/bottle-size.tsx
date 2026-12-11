"use client";

import { useOptimistic, useTransition } from "react";
import { BOTTLE_SIZES, bottleLabel } from "@/lib/measure";
import { saveBottleSize } from "./actions";

/** "Our bottles hold 2½ cups": every batch recipe scales to fill one. */
export function BottleSize({ ml }: { ml: number }) {
  const [, start] = useTransition();
  const [value, set] = useOptimistic(ml);
  return (
    <label className="flex min-h-[56px] items-center justify-between gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface py-2 pr-2 pl-4">
      <span className="min-w-0 truncate text-[15px] text-lounge-muted">Our bottles hold</span>
      <span className="relative flex-none">
        <select
          value={value}
          onChange={(e) => {
            const v = Number(e.target.value);
            start(async () => {
              set(v);
              await saveBottleSize(v);
            });
          }}
          className="h-10 appearance-none rounded-full border border-lounge-gold bg-lounge-bg pr-9 pl-4 text-[16px] font-semibold text-lounge-gold focus:outline-none"
        >
          {BOTTLE_SIZES.some(([v]) => v === value) ? null : <option value={value}>{bottleLabel(value)}</option>}
          {BOTTLE_SIZES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-lounge-gold">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
    </label>
  );
}
