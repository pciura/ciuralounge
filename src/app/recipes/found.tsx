"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { TasteDots } from "@/components/tastes";
import type { TasteKey } from "@/lib/tastes";
import { formatMeasure, ICE_LABEL, METHOD_LABEL } from "@/lib/drink";
import type { FoundDrink, FoundLine } from "@/server/web-lookup";

export const WEB_KEY_HELP = "Web lookup isn't set up yet. The bartender can paste its key in Who's Mixing, under Web Lookup Key.";

const measure = (l: FoundLine) => formatMeasure(l.amount, l.unit, 1, "oz").amount;

function InBar({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="flex h-6 flex-none items-center gap-1 rounded-full border border-lounge-mint px-2 text-[12px] font-bold whitespace-nowrap text-lounge-mint">
      <Icon name="check" size={13} />
      In Bar
    </span>
  ) : (
    <span className="flex h-6 flex-none items-center rounded-full border border-lounge-amber px-2 text-[12px] font-bold whitespace-nowrap text-lounge-amber">Need It</span>
  );
}

export function SourceChips({ sources }: { sources: FoundDrink["sources"] }) {
  if (!sources.length) return null;
  return (
    <div className="flex gap-1.5 overflow-hidden">
      {sources.map((s) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-[30px] min-w-0 flex-none items-center gap-1.5 rounded-full border border-lounge-line px-2.5 text-[13px] whitespace-nowrap text-lounge-text"
        >
          <span className="text-lounge-gold">
            <Icon name="link" size={14} />
          </span>
          {s.title}
        </a>
      ))}
    </div>
  );
}

/** Fill It In's answer on the recipe form: spec, In Bar / Need It, how it's served, history, sources. */
export function FoundCard({ drink }: { drink: FoundDrink }) {
  const facts: [string, string][] = [
    ["Glass", drink.glass ?? "Any"],
    ["Method", METHOD_LABEL[drink.method]],
    ["Ice", ICE_LABEL[drink.ice] ?? "Cubes"],
    ["Garnish", drink.garnish ?? "None"],
  ];
  return (
    <section aria-label="Found on the web" className="flex flex-col gap-3 rounded-[14px] border border-lounge-gold bg-lounge-surface p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="eyebrow flex-none">Found on the Web</h2>
        {drink.sources.length > 1 ? <span className="truncate text-[13px] text-lounge-muted">{drink.sources.length} sources</span> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate font-display text-[22px] font-semibold text-lounge-text">{drink.name}</span>
        {drink.byline ? <span className="truncate text-[13px] text-lounge-muted">{drink.byline}</span> : null}
      </div>
      <ul>
        {drink.lines.map((l) => (
          <li key={l.name} className="flex h-10 items-center gap-2.5 border-b border-lounge-line last:border-b-0">
            <span className="w-[64px] flex-none truncate font-display text-[15px] font-semibold text-lounge-gold">{measure(l)}</span>
            <span className="min-w-0 flex-1 truncate text-[15px] text-lounge-text">{l.name}</span>
            <InBar ok={l.inBar} />
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-4 gap-1.5">
        {facts.map(([k, v]) => (
          <div key={k} className="flex min-w-0 flex-col items-center gap-0.5 rounded-[10px] border border-lounge-line px-1 py-2">
            <span className="text-[10px] font-bold tracking-[0.1em] text-lounge-muted uppercase">{k}</span>
            <span className="w-full truncate text-center text-[13px] font-semibold text-lounge-text">{v}</span>
          </div>
        ))}
      </div>
      {drink.about ? <p className="text-[14px] leading-relaxed text-lounge-muted">{drink.about}</p> : null}
      <SourceChips sources={drink.sources} />
    </section>
  );
}

/** One Inspire Me idea. */
export function IdeaCard({ idea, busy, onSave, onMake }: { idea: FoundDrink; busy: boolean; onSave: () => void; onMake: () => void }) {
  const missing = idea.lines.filter((l) => !l.inBar && !l.optional);
  const ok = missing.length === 0;
  const spec = idea.lines.map((l) => `${measure(l)} ${l.name}`).join(" · ") + (idea.garnish ? ` · ${idea.garnish}` : "");
  return (
    <article className="flex flex-col gap-2.5 rounded-[14px] border border-lounge-line bg-lounge-surface p-3.5">
      <div className="flex items-start gap-2.5">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-display text-[19px] font-semibold text-lounge-text">{idea.name}</span>
          {idea.byline ? <span className="truncate text-[13px] text-lounge-muted">{idea.byline}</span> : null}
        </span>
        {ok ? (
          <span className="flex h-6 flex-none items-center gap-1 rounded-full border border-lounge-mint px-2 text-[12px] font-bold whitespace-nowrap text-lounge-mint">
            <Icon name="check" size={13} />
            All In Our Bar
          </span>
        ) : (
          <span className="flex h-6 max-w-[150px] flex-none items-center rounded-full border border-lounge-amber px-2 text-[12px] font-bold whitespace-nowrap text-lounge-amber">
            <span className="truncate">{missing.length === 1 ? `Need ${missing[0]!.name}` : `Need ${missing.length} Bottles`}</span>
          </span>
        )}
      </div>
      <p className="text-[14px] leading-snug text-lounge-text">{spec}</p>
      {idea.about ? <p className="text-[13px] leading-snug text-lounge-muted">{idea.about}</p> : null}
      <div className="flex min-w-0 items-center gap-2">
        <TasteDots tastes={idea.tastes as TasteKey[]} />
        {idea.sources[0] ? (
          <a href={idea.sources[0].url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-1 text-[13px] text-lounge-muted">
            <span className="flex-none text-lounge-gold">
              <Icon name="link" size={13} />
            </span>
            <span className="truncate">{idea.sources[0].title}</span>
          </a>
        ) : null}
      </div>
      <div className={`grid gap-2 ${ok ? "grid-cols-2" : "grid-cols-1"}`}>
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="flex h-[42px] items-center justify-center gap-1.5 rounded-full border border-lounge-gold text-[14px] font-bold whitespace-nowrap text-lounge-gold"
        >
          <Icon name="plus" size={16} />
          Save to Recipes
        </button>
        {ok ? (
          <button type="button" disabled={busy} onClick={onMake} className="flex h-[42px] items-center justify-center rounded-full bg-lounge-gold text-[14px] font-bold whitespace-nowrap text-lounge-bg">
            Make It
          </button>
        ) : null}
      </div>
      {!ok ? (
        <p className="-mt-0.5 text-center text-[13px] text-lounge-muted">
          Saving puts {missing.length === 1 ? missing[0]!.name : "the missing bottles"} on the Shopping list.
        </p>
      ) : null}
    </article>
  );
}

const STEPS = ["Searching the web…", "Reading the recipes…", "Checking our bar…", "Almost there…"];
/** While Claude searches (it takes a little while): a gentle pulse and changing words. */
export function Searching({ label }: { label?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, STEPS.length - 1)), 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <div role="status" className="flex items-center justify-center gap-2.5 rounded-[14px] border border-dashed border-lounge-line px-4 py-5 text-[15px] text-lounge-muted">
      <span className="animate-pulse text-lounge-gold">
        <Icon name="globe" size={20} />
      </span>
      {label ?? STEPS[i]}
    </div>
  );
}
