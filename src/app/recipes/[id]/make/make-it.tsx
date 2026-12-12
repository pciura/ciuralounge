"use client";

import { Sheet } from "@/app/bar/add-by-photo";
import { GarnishGuide } from "@/components/garnish-guide";
import type { GarnishGuide as GarnishGuideData } from "@/lib/garnish";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { markMadeForm } from "../../actions";
import { DRINKER_EVENT } from "./who-for";
import { Icon, type IconName } from "@/components/icons";
import { formatMeasure, type Unit } from "@/lib/drink";
import { SERVINGS, useUnits } from "@/lib/use-units";

type Line = { id: number; name: string; amount: number | null; unit: Unit; optional: boolean; note: string | null };

/** Keeps the phone's screen on while mixing, where the browser allows it. */
function useWakeLock() {
  useEffect(() => {
    type Sentinel = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<Sentinel> } };
    if (!nav.wakeLock) return;
    let lock: Sentinel | null = null;
    let gone = false;
    const take = () => {
      if (document.visibilityState !== "visible") return;
      nav.wakeLock!
        .request("screen")
        .then((l) => {
          if (gone) void l.release();
          else lock = l;
        })
        .catch(() => {});
    };
    take();
    document.addEventListener("visibilitychange", take);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", take);
      void lock?.release().catch(() => {});
    };
  }, []);
}

/** Full-screen mixing view: everything on one screen, tap each measure as you pour. */
export function MakeIt({
  recipeId,
  back,
  name,
  initialServings,
  prep,
  lines,
  steps,
  whoFor,
  finish,
  tip,
  garnish = [],
  drinker = null,
  needsDrinker = false,
}: {
  recipeId: number;
  /** Who the drink is for when Mark as Made is tapped (from "Who's It For?"). */
  drinker?: string | null;
  needsDrinker?: boolean;
  /** The recipe card to go back to (with its swaps). */
  back: string;
  name: string;
  initialServings: number;
  prep: { icon: IconName; label: string; value: string }[];
  lines: Line[];
  steps: string[];
  /** "Who's It For?" (cocktails only). */
  whoFor?: React.ReactNode;
  /** In place of Mark as Made: "Serve It" when the drink is someone's request. */
  finish?: React.ReactNode;
  /** A one-line bartender's tip, e.g. the saline hint. */
  tip?: string | null;
  /** How-to-cut guides for the garnish, opened from the Garnish line. */
  garnish?: GarnishGuideData[];
}) {
  const [servings, setServings] = useState(initialServings);
  const [units, setUnits] = useUnits();
  const [poured, setPoured] = useState<Set<number>>(new Set());
  const [step, setStep] = useState(0);
  const [showGarnish, setShowGarnish] = useState(false);
  useWakeLock();

  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  const toggle = (lineId: number) =>
    setPoured((p) => {
      const next = new Set(p);
      if (next.has(lineId)) next.delete(lineId);
      else next.add(lineId);
      return next;
    });

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-lounge-bg px-4 pt-[calc(env(safe-area-inset-top)+8px)] pb-[calc(env(safe-area-inset-bottom)+12px)]">
      <div className="mx-auto flex h-full w-full max-w-xl min-h-0 flex-col gap-3">
        <header className="flex h-12 flex-none items-center gap-2">
          <Link href={back} aria-label="Close" className="-ml-2 flex size-11 flex-none items-center justify-center text-lounge-muted">
            <Icon name="close" size={22} />
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-center font-display text-[21px] font-semibold">{name}</h1>
          <div className="grid w-[88px] flex-none grid-cols-2 gap-0.5 rounded-full border border-lounge-line p-0.5" role="radiogroup" aria-label="Units">
            {(["oz", "ml"] as const).map((u) => (
              <button
                key={u}
                type="button"
                role="radio"
                aria-checked={units === u}
                onClick={() => setUnits(u)}
                className={`h-8 rounded-full text-[14px] font-semibold ${units === u ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"}`}
              >
                {u}
              </button>
            ))}
          </div>
        </header>

        {whoFor}

        <section aria-label="Get ready" className="flex-none overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
          <ul className="grid grid-cols-3">
            {prep.filter((p) => p.label !== "Garnish").map((p) => (
              <li key={p.label} className="flex min-w-0 flex-col items-center gap-0.5 border-r border-lounge-line px-1 py-2 last:border-r-0">
                <span className="text-lounge-gold">
                  <Icon name={p.icon} size={22} />
                </span>
                <span className="text-[10px] font-bold tracking-[0.1em] text-lounge-muted uppercase">{p.label}</span>
                <span className="w-full truncate text-center text-[14px] font-semibold text-lounge-text">{p.value}</span>
              </li>
            ))}
          </ul>
          {prep
            .filter((p) => p.label === "Garnish")
            .map((p) => (
              <p key={p.label} className="flex h-10 items-center gap-2.5 border-t border-lounge-line px-3.5">
                <span className="flex-none text-lounge-gold">
                  <Icon name={p.icon} size={20} />
                </span>
                <span className="flex-none text-[10px] font-bold tracking-[0.1em] text-lounge-muted uppercase">{p.label}</span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-lounge-text">{p.value}</span>
                {garnish.length ? (
                  <button type="button" onClick={() => setShowGarnish(true)} className="-mr-1.5 flex h-10 flex-none items-center px-1.5 text-[13px] font-bold text-lounge-gold">
                    Show Me
                  </button>
                ) : null}
              </p>
            ))}
        </section>

        {tip ? (
          <p className="flex h-9 flex-none items-center gap-2 rounded-full border border-lounge-line px-3.5 text-[13px] text-lounge-muted">
            <span className="flex-none text-lounge-gold">
              <Icon name="sparkle" size={16} />
            </span>
            <span className="min-w-0 flex-1 truncate">{tip}</span>
          </p>
        ) : null}

        <ul className="flex min-h-0 flex-1 flex-col gap-2" aria-label="Pour">
          {lines.map((l) => {
            const m = formatMeasure(l.amount, l.unit, servings, units);
            const done = poured.has(l.id);
            const sub = [l.note, l.optional ? "optional" : null].filter(Boolean).join(" · ");
            return (
              <li key={l.id} className="flex max-h-[92px] min-h-[52px] flex-1">
                <button
                  type="button"
                  aria-pressed={done}
                  onClick={() => toggle(l.id)}
                  className={`flex w-full items-center gap-3 rounded-[14px] border px-3.5 text-left transition-colors ${
                    done ? "border-lounge-line bg-lounge-surface/40" : "border-lounge-gold/70 bg-lounge-surface"
                  }`}
                >
                  <span
                    className={`flex size-8 flex-none items-center justify-center rounded-full border ${
                      done ? "border-lounge-gold bg-lounge-gold text-lounge-bg" : "border-lounge-line text-transparent"
                    }`}
                  >
                    <Icon name="check" size={18} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`truncate text-[18px] font-semibold ${done ? "text-lounge-muted line-through" : "text-lounge-text"}`}>{l.name}</span>
                    {sub || m.detail ? (
                      <span className="truncate text-[13px] text-lounge-muted">{[sub, m.detail].filter(Boolean).join(" · ")}</span>
                    ) : null}
                  </span>
                  <span className={`flex-none text-[26px] font-bold whitespace-nowrap tabular-nums ${done ? "text-lounge-muted" : "text-lounge-gold"}`}>
                    {m.amount}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {steps.length ? (
          <section aria-label="Method" className="flex h-[112px] flex-none items-stretch gap-1 rounded-[14px] border border-lounge-line bg-lounge-surface">
            <button
              type="button"
              aria-label="Previous step"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              className="flex w-10 flex-none items-center justify-center text-lounge-gold disabled:text-lounge-line"
            >
              <Icon name="back" size={22} />
            </button>
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-2">
              <p className="eyebrow">
                Step {step + 1} of {steps.length}
              </p>
              <p className="line-clamp-3 text-[16px] leading-snug text-lounge-text">{steps[step]}</p>
            </div>
            <button
              type="button"
              aria-label="Next step"
              disabled={step >= steps.length - 1}
              onClick={() => setStep(step + 1)}
              className="flex w-10 flex-none items-center justify-center text-lounge-gold disabled:text-lounge-line"
            >
              <Icon name="next" size={22} />
            </button>
          </section>
        ) : null}

        <footer className="flex flex-none items-center gap-2">
          <div className="grid min-w-0 flex-1 grid-cols-4 gap-0.5 rounded-full border border-lounge-line p-1" role="radiogroup" aria-label="How many drinks">
            {SERVINGS.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={servings === n}
                onClick={() => setServings(n)}
                className={`h-10 min-w-0 rounded-full text-[15px] font-semibold whitespace-nowrap ${
                  servings === n ? "bg-lounge-gold text-lounge-bg" : "text-lounge-muted"
                }`}
              >
                ×{n}
              </button>
            ))}
          </div>
          {finish ?? <MarkMade recipeId={recipeId} drinker={drinker} needsDrinker={needsDrinker} />}
        </footer>
      </div>
      {showGarnish ? (
        <Sheet title={name} eyebrow="How to Garnish" onClose={() => setShowGarnish(false)}>
          <GarnishGuide guides={garnish} framed={false} />
          <button type="button" onClick={() => setShowGarnish(false)} className="h-12 flex-none rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg">
            Back to Mixing
          </button>
        </Sheet>
      ) : null}
    </div>
  );
}

/** "Mark as Made": logs it (Last Made, tasting log) and closes to the recipe, where stars are optional. */
function MarkMade({ recipeId, drinker: first, needsDrinker }: { recipeId: number; drinker: string | null; needsDrinker: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [drinker, setDrinker] = useState(first);
  useEffect(() => {
    const on = (e: Event) => {
      setDrinker(String((e as CustomEvent<string>).detail));
      setError(null);
    };
    window.addEventListener(DRINKER_EVENT, on);
    return () => window.removeEventListener(DRINKER_EVENT, on);
  }, []);
  return (
    <div className="relative w-[172px] flex-none">
      {error ? (
        <p role="alert" className="absolute right-0 bottom-[calc(100%+8px)] w-[240px] rounded-[10px] border border-lounge-line bg-lounge-surface px-3 py-2 text-[13px] text-lounge-amber">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            if (needsDrinker && !drinker) {
              setError("Tap who it's for first.");
              return;
            }
            const res = await markMadeForm(recipeId, new Date().toLocaleDateString("en-CA"), drinker);
            if (res?.error) setError(res.error);
          })
        }
        className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-lounge-gold font-display text-[16px] font-semibold whitespace-nowrap text-lounge-bg disabled:opacity-60"
      >
        <Icon name="check" size={18} />
        {pending ? "Saving…" : "Mark as Made"}
      </button>
    </div>
  );
}
