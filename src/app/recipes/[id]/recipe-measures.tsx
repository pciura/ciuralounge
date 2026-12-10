"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { formatMeasure, type Method, type Unit } from "@/lib/drink";
import { SERVINGS, useUnits } from "@/lib/use-units";

export type MeasureLine = {
  id: number;
  name: string;
  amount: number | null;
  unit: Unit;
  optional: boolean;
  note: string | null;
  inStock: boolean;
};

/** Ingredients with amounts, for 1, 2, 4 or 8 drinks, in oz or ml. A gold check means it's in our bar. */
export function RecipeMeasures({
  id,
  method,
  lines,
  children,
}: {
  id: number;
  method: Method;
  lines: MeasureLine[];
  /** Shown between the ingredients and the Make it button. */
  children?: React.ReactNode;
}) {
  const [servings, setServings] = useState<number>(1);
  const [units, setUnits] = useUnits();
  const missing = lines.filter((l) => !l.optional && !l.inStock).length;

  return (
    <section aria-label="Ingredients" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="grid min-w-0 flex-1 grid-cols-4 gap-1 rounded-full border border-lounge-line p-1" role="radiogroup" aria-label="How many drinks">
          {SERVINGS.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={servings === n}
              onClick={() => setServings(n)}
              className={`h-9 rounded-full text-[15px] font-semibold whitespace-nowrap ${
                servings === n ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"
              }`}
            >
              ×{n}
            </button>
          ))}
        </div>
        <div className="grid w-[104px] flex-none grid-cols-2 gap-1 rounded-full border border-lounge-line p-1" role="radiogroup" aria-label="Units">
          {(["oz", "ml"] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={units === u}
              onClick={() => setUnits(u)}
              className={`h-9 rounded-full text-[15px] font-semibold ${units === u ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"}`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
        {lines.map((l) => {
          const m = formatMeasure(l.amount, l.unit, servings, units);
          const sub = [l.note, l.optional ? "optional" : null, l.inStock ? null : "not in the bar"].filter(Boolean).join(" · ");
          return (
            <li key={l.id} className="flex min-h-[60px] items-center gap-3 border-b border-lounge-line py-2.5 pr-4 pl-3.5 last:border-b-0">
              <span
                className={`flex size-6 flex-none items-center justify-center rounded-full border ${
                  l.inStock ? "border-lounge-gold bg-lounge-gold text-lounge-bg" : "border-lounge-line text-transparent"
                }`}
                aria-label={l.inStock ? "In the bar" : "Not in the bar"}
                role="img"
              >
                <Icon name="check" size={15} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[16px] font-semibold text-lounge-text">{l.name}</span>
                {sub ? <span className={`truncate text-[13px] ${l.inStock ? "text-lounge-muted" : "text-lounge-amber"}`}>{sub}</span> : null}
              </span>
              <span className="flex flex-none flex-col items-end">
                <span className="text-[18px] font-bold whitespace-nowrap text-lounge-gold tabular-nums">{m.amount}</span>
                {m.detail ? <span className="text-[13px] whitespace-nowrap text-lounge-muted">{m.detail}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
      {missing ? (
        <p className="text-[14px] text-lounge-muted">
          {missing === 1 ? "1 ingredient isn't" : `${missing} ingredients aren't`} in the bar.{" "}
          <Link href="/bar" className="text-lounge-gold underline underline-offset-4">
            Update the bar
          </Link>
        </p>
      ) : null}
      {children}
      <Link
        href={`/recipes/${id}/make${servings > 1 ? `?serves=${servings}` : ""}`}
        className="mt-2 flex h-[52px] items-center justify-center gap-2 rounded-full bg-lounge-gold font-display text-[17px] font-semibold text-lounge-bg"
      >
        <Icon name={method} size={22} />
        {servings > 1 ? `Make ${servings}` : "Make it"}
      </Link>
    </section>
  );
}
