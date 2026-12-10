"use client";

import { useState } from "react";
import { kitchenVolume, millilitres } from "@/lib/measure";
import { scaleItem, type ScalableItem } from "@/lib/prep-scale";

type Item = ScalableItem & { note: string | null };

/** Ingredient amounts, scaled to fill half, one or two of our bottles, or the recipe as written. */
export function Scaler({
  items,
  yieldMl,
  bottleMl,
  fillsBottle,
}: {
  items: Item[];
  yieldMl: number;
  bottleMl: number;
  fillsBottle: boolean;
}) {
  const options: { key: string; label: string; ml: number }[] = [
    { key: "half", label: "½ bottle", ml: bottleMl / 2 },
    { key: "one", label: "1 bottle", ml: bottleMl },
    { key: "two", label: "2 bottles", ml: bottleMl * 2 },
    { key: "recipe", label: "Recipe", ml: yieldMl },
  ];
  const [choice, setChoice] = useState(fillsBottle ? "one" : "recipe");
  const target = options.find((o) => o.key === choice)!;
  const factor = target.ml / yieldMl;

  return (
    <section aria-label="Ingredients" className="flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-1 rounded-full border border-lounge-line p-1" role="radiogroup" aria-label="How much to make">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={choice === o.key}
            onClick={() => setChoice(o.key)}
            className={`h-10 min-w-0 rounded-full text-[14px] font-semibold whitespace-nowrap ${
              choice === o.key ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="text-[14px] text-lounge-muted">
        Makes about <span className="text-lounge-text">{millilitres(target.ml)}</span> ({kitchenVolume(target.ml)})
      </p>
      <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
        {items.map((it) => {
          const s = scaleItem(it, factor);
          return (
            <li key={it.label} className="flex min-h-[60px] items-center gap-3 border-b border-lounge-line py-2.5 pr-4 pl-4 last:border-b-0">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[16px] font-semibold text-lounge-text">{it.label}</span>
                {it.note ? <span className="truncate text-[13px] text-lounge-muted">{it.note}</span> : null}
              </span>
              <span className="flex flex-none flex-col items-end">
                <span className="text-[18px] font-bold text-lounge-gold tabular-nums">{s.amount}</span>
                {s.kitchen ? <span className="text-[13px] text-lounge-muted">{s.kitchen}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
