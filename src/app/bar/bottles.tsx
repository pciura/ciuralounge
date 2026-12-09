"use client";

import { useOptimistic, useTransition } from "react";
import { Icon } from "@/components/icons";
import { toggleLow, toggleStock } from "./actions";
import { BottleThumb } from "./bar-photo";

export type Item = {
  id: number;
  name: string;
  abv: number;
  inStock: boolean;
  low: boolean;
  brand: string | null;
  photo: string | null;
};
type Group = { category: string; label: string; items: Item[] };
type Change = { id: number; inStock?: boolean; low?: boolean };

const detail = (i: Item) =>
  [i.brand, i.abv > 0 ? (i.brand ? `${i.abv}%` : `${i.abv}% ABV`) : null].filter(Boolean).join(" · ");

/** Bottles by category. Tap a row to mark it in or out; "Low" flags it as running low. */
export function Bottles({ groups }: { groups: Group[] }) {
  const [, start] = useTransition();
  const [view, apply] = useOptimistic(groups, (gs: Group[], c: Change) =>
    gs.map((g) => ({
      ...g,
      items: g.items.map((i) => {
        if (i.id !== c.id) return i;
        const next = { ...i, ...c };
        if (c.inStock === false) next.low = false;
        if (c.low === true) next.inStock = true;
        return next;
      }),
    })),
  );

  const change = (c: Change, run: () => Promise<void>) =>
    start(async () => {
      apply(c);
      await run();
    });

  return (
    <div className="flex flex-col gap-6">
      {view.map((g) => {
        const have = g.items.filter((i) => i.inStock).length;
        return (
          <section key={g.category} className="flex flex-col gap-2.5" aria-label={g.label}>
            <div className="flex items-baseline justify-between">
              <h2 className="eyebrow">{g.label}</h2>
              <span className="text-[13px] text-lounge-muted">
                {have} of {g.items.length}
              </span>
            </div>
            <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
              {g.items.map((i) => (
                <li key={i.id} className="flex items-center border-b border-lounge-line last:border-b-0">
                  <button
                    type="button"
                    aria-pressed={i.inStock}
                    onClick={() => change({ id: i.id, inStock: !i.inStock }, () => toggleStock(i.id, !i.inStock))}
                    className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 py-2 pr-2 pl-4 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-7 flex-none items-center justify-center rounded-full ${
                        i.inStock ? "bg-lounge-gold text-lounge-bg" : "border-[1.5px] border-lounge-line"
                      }`}
                    >
                      {i.inStock ? <Icon name="check" size={16} /> : null}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span
                        className={`truncate text-[16px] font-semibold ${i.inStock ? "text-lounge-text" : "text-lounge-muted"}`}
                      >
                        {i.name}
                      </span>
                      {detail(i) ? <span className="truncate text-[12px] text-lounge-muted">{detail(i)}</span> : null}
                    </span>
                  </button>
                  <BottleThumb id={i.id} name={i.name} photo={i.photo} />
                  <button
                    type="button"
                    aria-pressed={i.low}
                    aria-label={`${i.name} running low`}
                    onClick={() => change({ id: i.id, low: !i.low }, () => toggleLow(i.id, !i.low))}
                    className={`mr-3 ml-2.5 flex h-8 flex-none items-center rounded-full px-3 text-[12px] font-bold tracking-[0.06em] uppercase ${
                      i.low
                        ? "bg-lounge-amber text-lounge-bg"
                        : "border border-lounge-line text-lounge-muted"
                    }`}
                  >
                    Low
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
