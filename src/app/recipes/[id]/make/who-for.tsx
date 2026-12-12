"use client";

import { useState, useTransition } from "react";
import type { Drinker, DrinkerKey } from "@/server/rounds";
import { pickDrinker } from "../../actions";

export type WhoForState = { roundId: number | null; selected: DrinkerKey | null; tab: Drinker[] };
/** Tells Mark as Made who's picked. */
export const DRINKER_EVENT = "lounge:drinker";

const nth = (n: number) => ["1st", "2nd", "3rd"][n - 1] ?? `${n}th`;

/** "Who's It For?": a row of circles (us two, Guest 1 to 5). The drink counts for whoever's ringed, when Mark as Made is tapped. */
export function WhoFor({ recipeId, initial, locked }: { recipeId: number; initial: WhoForState; locked: boolean }) {
  const [state, setState] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const sel = state.tab.find((p) => p.key === state.selected) ?? null;

  const pick = (key: DrinkerKey) =>
    start(async () => {
      setError(null);
      const res = await pickDrinker(recipeId, state.roundId, key);
      if ("error" in res) setError(res.error);
      else {
        setState(res);
        window.dispatchEvent(new CustomEvent(DRINKER_EVENT, { detail: res.selected }));
      }
    });

  const note = error
    ? error
    : locked && sel
      ? `${sel.name}'s request`
      : sel
        ? `For ${sel.name} · ${nth(sel.count + 1)} tonight`
        : state.tab.every((p) => p.full)
          ? "Everyone's had three. Water time."
          : "Tap who it's for";

  return (
    <section aria-label="Who's it for" className={`flex-none rounded-[14px] border bg-lounge-surface px-2.5 pt-2.5 pb-3 ${sel ? "border-lounge-gold" : "border-lounge-line"}`}>
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <h2 className="eyebrow flex-none">Who&apos;s It For?</h2>
        <span className={`min-w-0 truncate text-[13px] ${error ? "text-lounge-amber" : "text-lounge-muted"}`}>{note}</span>
      </div>
      <div className="mt-2.5 flex justify-between" role="radiogroup" aria-label="Who's it for">
        {state.tab.map((p) => {
          const on = p.key === state.selected;
          return (
            <button
              key={p.key}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${p.name}, ${p.count} of 3 tonight${p.full && !on ? ", water next" : ""}`}
              disabled={pending || locked || (p.full && !on)}
              onClick={() => pick(p.key)}
              className={`flex flex-col items-center gap-1.5 ${p.full && !on ? "opacity-40" : ""}`}
            >
              <span
                className="flex size-[38px] items-center justify-center rounded-full font-display text-[15px] font-bold text-lounge-bg"
                style={{ background: p.color, boxShadow: on ? "0 0 0 2px var(--color-lounge-surface), 0 0 0 4px var(--color-lounge-gold)" : undefined }}
              >
                {p.letter}
              </span>
              <span className="flex gap-0.5" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`size-[5px] rounded-full ${i < p.count ? "bg-lounge-gold" : "border border-lounge-line"}`} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
