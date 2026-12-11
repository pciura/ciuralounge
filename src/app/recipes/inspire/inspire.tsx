"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import type { FoundDrink } from "@/server/web-lookup";
import { IdeaCard, Searching } from "../found";
import { inspire, saveIdea } from "../lookup-actions";

/** Describe a mood (or tap a chip) and get three ideas from the web, each ready to save or make. */
export function Inspire({ ready, chips }: { ready: boolean; chips: { key: string; label: string }[] }) {
  const [wish, setWish] = useState("");
  const [chip, setChip] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<FoundDrink[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, ask] = useTransition();
  const [saving, save] = useTransition();

  const go = (c = chip) => {
    if (!ready) return;
    setError(null);
    if (!wish.trim() && !c) return setError("Describe what you're in the mood for, or tap one of the ideas.");
    ask(async () => {
      const res = await inspire(wish, c);
      if ("error" in res) {
        setError(res.error);
        setIdeas(null);
      } else setIdeas(res.ideas);
    });
  };
  const keep = (idea: FoundDrink, then: "recipe" | "make") =>
    save(async () => {
      const res = await saveIdea(idea, then);
      if (res?.error) setError(res.error);
    });

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className={`flex h-[52px] items-center gap-2.5 rounded-[14px] border bg-lounge-surface pr-1.5 pl-3.5 ${ready ? "border-lounge-gold" : "border-lounge-line opacity-60"}`}
      >
        <input
          value={wish}
          onChange={(e) => setWish(e.target.value)}
          disabled={!ready}
          maxLength={160}
          enterKeyHint="search"
          placeholder="Smoky and bitter, for a cold night"
          aria-label="What are you in the mood for?"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-lounge-text placeholder:text-lounge-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={!ready || asking}
          aria-label="Inspire me"
          className="flex size-10 flex-none items-center justify-center rounded-full bg-lounge-gold text-lounge-bg"
        >
          <Icon name="sparkle" size={20} />
        </button>
      </form>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]" role="group" aria-label="Ideas">
        {chips.map((c) => {
          const on = chip === c.key;
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={on}
              disabled={!ready || asking}
              onClick={() => {
                const next = on ? null : c.key;
                setChip(next);
                if (next && !wish.trim()) go(next);
              }}
              className={`flex h-[34px] flex-none items-center rounded-full border px-3 text-[14px] font-semibold whitespace-nowrap ${
                on ? "border-lounge-gold bg-lounge-gold/15 text-lounge-gold" : "border-lounge-line text-lounge-text"
              } ${ready ? "" : "opacity-60"}`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="rounded-[10px] border border-lounge-amber px-3.5 py-2.5 text-[15px] text-lounge-amber">
          {error}
        </p>
      ) : null}
      {asking ? <Searching /> : null}

      {ideas && !asking ? (
        <section aria-label="Ideas" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="eyebrow">
              {ideas.length} {ideas.length === 1 ? "Idea" : "Ideas"} for Tonight
            </h2>
            <button type="button" onClick={() => go()} className="text-[13px] font-semibold text-lounge-gold">
              More Ideas
            </button>
          </div>
          {ideas.map((idea) => (
            <IdeaCard key={idea.name} idea={idea} busy={saving} onSave={() => keep(idea, "recipe")} onMake={() => keep(idea, "make")} />
          ))}
        </section>
      ) : null}
    </div>
  );
}
