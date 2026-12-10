"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { formatMeasure, type Method, type Unit } from "@/lib/drink";
import { SERVINGS, useUnits } from "@/lib/use-units";
import { Sheet } from "../../bar/add-by-photo";
import { outOfThis } from "../actions";

export type SwapChoice = { id: number; name: string; inStock: boolean; note: string | null };

export type MeasureLine = {
  id: number;
  name: string;
  amount: number | null;
  unit: Unit;
  optional: boolean;
  note: string | null;
  inStock: boolean;
  bottles: number;
  swappedFrom: { id: number; name: string } | null;
  /** Swaps for the recipe's own ingredient on this line. */
  swaps: SwapChoice[];
};

export type ElseDrink = { id: number; name: string; href: string; sub: string };

type Pair = { fromId: number; toId: number };
const query = (pairs: Pair[]) => (pairs.length ? `?swap=${pairs.map((p) => `${p.fromId}-${p.toId}`).join(",")}` : "");

/** Ingredients with amounts, for 1, 2, 4 or 8 drinks, in oz or ml. Tap one for swaps or "I'm out of this". */
export function RecipeMeasures({
  id,
  method,
  lines,
  pairs,
  elsewhere,
  children,
}: {
  id: number;
  method: Method;
  lines: MeasureLine[];
  /** Swaps in use on this card. */
  pairs: Pair[];
  /** Other drinks we can make right now. */
  elsewhere: ElseDrink[];
  /** Shown between the ingredients and the Make it button. */
  children?: React.ReactNode;
}) {
  const [servings, setServings] = useState<number>(1);
  const [units, setUnits] = useUnits();
  const [openId, setOpenId] = useState<number | null>(null);
  const missing = lines.filter((l) => !l.optional && !l.inStock).length;
  const open = lines.find((l) => l.id === openId) ?? null;
  const makeQuery = [query(pairs).slice(1), servings > 1 ? `serves=${servings}` : ""].filter(Boolean).join("&");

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

      {pairs.length ? (
        <div className="flex items-center gap-3 rounded-[14px] border border-lounge-gold bg-lounge-gold/10 py-2.5 pr-2 pl-3.5">
          <span className="flex-none text-lounge-gold">
            <Icon name="sparkle" size={20} />
          </span>
          <p className="min-w-0 flex-1 truncate text-[15px] text-lounge-text">
            With {lines.filter((l) => l.swappedFrom).map((l) => l.name).join(" and ")}
          </p>
          <Link href={`/recipes/${id}`} replace className="flex h-9 flex-none items-center px-2 text-[14px] font-semibold text-lounge-gold">
            Original
          </Link>
        </div>
      ) : null}

      <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
        {lines.map((l) => {
          const m = formatMeasure(l.amount, l.unit, servings, units);
          const canSwap = !l.inStock && l.swaps.some((s) => s.inStock);
          const sub = [
            l.swappedFrom ? `for ${l.swappedFrom.name.toLowerCase()}` : null,
            l.note,
            l.optional ? "optional" : null,
            l.inStock ? null : canSwap ? "not in the bar · swap it" : "not in the bar",
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={l.id} className="border-b border-lounge-line last:border-b-0">
              <button type="button" onClick={() => setOpenId(l.id)} aria-haspopup="dialog" className="flex min-h-[60px] w-full items-center gap-3 py-2.5 pr-4 pl-3.5 text-left">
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
                  {sub ? (
                    <span className={`truncate text-[13px] ${l.inStock ? (l.swappedFrom ? "text-lounge-gold" : "text-lounge-muted") : "text-lounge-amber"}`}>{sub}</span>
                  ) : null}
                </span>
                <span className="flex flex-none flex-col items-end">
                  <span className="text-[18px] font-bold whitespace-nowrap text-lounge-gold tabular-nums">{m.amount}</span>
                  {m.detail ? <span className="text-[13px] whitespace-nowrap text-lounge-muted">{m.detail}</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {missing ? (
        <p className="text-[14px] text-lounge-muted">
          {missing === 1 ? "1 ingredient isn't" : `${missing} ingredients aren't`} in the bar. Tap one for swaps.
        </p>
      ) : null}
      {children}
      <Link
        href={`/recipes/${id}/make${makeQuery ? `?${makeQuery}` : ""}`}
        className="mt-2 flex h-[52px] items-center justify-center gap-2 rounded-full bg-lounge-gold font-display text-[17px] font-semibold text-lounge-bg"
      >
        <Icon name={method} size={22} />
        {servings > 1 ? `Make ${servings}` : "Make it"}
      </Link>

      {open ? <LineSheet key={open.id} recipeId={id} line={open} pairs={pairs} elsewhere={elsewhere} onClose={() => setOpenId(null)} /> : null}
    </section>
  );
}

function LineSheet({
  recipeId,
  line: l,
  pairs,
  elsewhere,
  onClose,
}: {
  recipeId: number;
  line: MeasureLine;
  pairs: Pair[];
  elsewhere: ElseDrink[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const originalId = l.swappedFrom?.id ?? l.id;
  const others = pairs.filter((p) => p.fromId !== originalId);
  const swapHref = (toId: number) => `/recipes/${recipeId}${query([...others, { fromId: originalId, toId }])}`;
  const out = () =>
    start(async () => {
      try {
        await outOfThis(l.id);
        setConfirming(false);
        router.refresh();
      } catch {
        setFailed(true);
      }
    });

  return (
    <Sheet title={l.name} onClose={onClose}>
      <p className="-mt-2 text-[15px] text-lounge-muted">
        {l.swappedFrom ? `Standing in for ${l.swappedFrom.name.toLowerCase()}. ` : ""}
        {l.inStock ? (l.bottles > 1 ? `In the bar: ${l.bottles} bottles.` : "In the bar.") : "Not in the bar."}
      </p>

      {l.swappedFrom ? (
        <Link href={`/recipes/${recipeId}${query(others)}`} replace onClick={onClose} className="flex h-11 items-center justify-center rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-gold">
          Use {l.swappedFrom.name.toLowerCase()} again
        </Link>
      ) : null}

      {l.inStock ? (
        confirming ? (
          <div className="flex flex-col gap-2.5 rounded-[14px] border border-lounge-amber p-3.5">
            <p className="text-[15px] text-lounge-text">
              Mark {l.name.toLowerCase()} as out?
              {l.bottles ? ` ${l.bottles === 1 ? "Its bottle" : `All ${l.bottles} bottles`} will count as finished, like in the Bar.` : ""}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setConfirming(false)} className="h-11 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted">
                Keep it
              </button>
              <button type="button" disabled={pending} onClick={out} className="h-11 rounded-full bg-lounge-amber text-[15px] font-bold text-lounge-bg disabled:opacity-60">
                {pending ? "Marking…" : "Yes, it's out"}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => (l.bottles ? setConfirming(true) : out())}
            disabled={pending}
            className="flex h-11 items-center justify-center rounded-full border border-lounge-amber text-[15px] font-semibold text-lounge-amber disabled:opacity-60"
          >
            {pending ? "Marking…" : "I'm out of this"}
          </button>
        )
      ) : null}
      {failed ? <p role="alert" className="text-[14px] text-lounge-amber">That didn&apos;t save. Try again.</p> : null}

      <div className="flex flex-col gap-2">
        <h3 className="eyebrow">Swaps</h3>
        {l.swaps.length ? (
          <ul className="overflow-hidden rounded-[14px] border border-lounge-line">
            {l.swaps.map((s) => {
              const current = s.id === l.id;
              return (
                <li key={s.id} className="flex min-h-[60px] items-center gap-3 border-b border-lounge-line py-2 pr-2 pl-3.5 last:border-b-0">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[16px] font-semibold text-lounge-text">{s.name}</span>
                    <span className="truncate text-[13px] text-lounge-muted">{s.note ?? ""}</span>
                  </span>
                  {current ? (
                    <span className="flex h-9 w-[76px] flex-none items-center justify-center text-[14px] text-lounge-gold">In use</span>
                  ) : s.inStock ? (
                    <Link href={swapHref(s.id)} replace onClick={onClose} className="flex h-9 w-[76px] flex-none items-center justify-center rounded-full bg-lounge-gold text-[14px] font-bold text-lounge-bg">
                      Use it
                    </Link>
                  ) : (
                    <span className="flex h-9 w-[76px] flex-none items-center justify-center text-[13px] text-lounge-muted">Not in bar</span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[15px] text-lounge-muted">No built-in swaps for this one.</p>
        )}
      </div>

      {!l.inStock && elsewhere.length ? (
        <div className="flex flex-col gap-2">
          <h3 className="eyebrow">Or make one of these now</h3>
          <ul className="overflow-hidden rounded-[14px] border border-lounge-line">
            {elsewhere.map((d) => (
              <li key={d.id} className="border-b border-lounge-line last:border-b-0">
                <Link href={d.href} onClick={onClose} className="flex min-h-[56px] items-center gap-3 py-2 pr-3 pl-3.5">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-display text-[16px] font-semibold text-lounge-text">{d.name}</span>
                    <span className="truncate text-[13px] text-lounge-muted">{d.sub}</span>
                  </span>
                  <span className="flex-none text-lounge-muted">
                    <Icon name="next" size={16} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Sheet>
  );
}
