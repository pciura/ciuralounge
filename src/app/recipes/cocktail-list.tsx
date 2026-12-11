"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Icon } from "@/components/icons";
import { DrinkList, DrinkRow } from "@/components/drink-row";
import { TasteChip } from "@/components/tastes";
import { TASTES, type TasteKey } from "@/lib/tastes";
import type { RecipeSummary } from "@/server/recipes";

/** All our cocktails (or mocktails), with a search box, a Favorites filter and taste filters. */
export function CocktailList({ recipes, kind }: { recipes: RecipeSummary[]; kind: "cocktail" | "mocktail" }) {
  const [query, setQuery] = useState("");
  const [favs, setFavs] = useState(false);
  const [taste, setTaste] = useState<TasteKey | null>(null);
  const q = useDeferredValue(query.trim().toLowerCase());
  const shown = recipes.filter((r) => (!favs || r.favorite) && (!taste || r.tastes.includes(taste)) && (!q || q.split(/\s+/).every((w) => r.search.includes(w))));
  const favCount = recipes.filter((r) => r.favorite).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-lounge-line bg-lounge-surface pr-2 pl-3.5 text-lounge-muted focus-within:border-lounge-gold">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search drinks or ingredients"
            aria-label="Search drinks or ingredients"
            enterKeyHint="search"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-lounge-text outline-none placeholder:text-lounge-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="flex size-8 flex-none items-center justify-center">
              <Icon name="close" size={16} />
            </button>
          ) : null}
        </label>
        <button
          type="button"
          aria-pressed={favs}
          onClick={() => setFavs(!favs)}
          className={`flex h-11 flex-none items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-semibold ${
            favs ? "border-lounge-gold bg-lounge-gold text-lounge-bg" : "border-lounge-line text-lounge-muted"
          }`}
        >
          <Icon name="star" size={16} filled={favs} />
          {favCount}
        </button>
      </div>

      <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter by taste">
        {TASTES.filter((t) => recipes.some((r) => r.tastes.includes(t.key))).map((t) => (
          <button key={t.key} type="button" aria-pressed={taste === t.key} onClick={() => setTaste(taste === t.key ? null : t.key)} className="flex-none">
            <TasteChip taste={t.key} active={taste === t.key} />
          </button>
        ))}
      </div>

      {shown.length ? (
        <DrinkList>
          {shown.map((r) => (
            <DrinkRow
              key={r.id}
              href={`/recipes/${r.id}`}
              name={r.name}
              glass={r.glassIcon}
              photo={r.photo}
              favorite={r.favorite}
              sub={r.lineup}
              strength={r.strength.label}
              tastes={r.tastes}
            />
          ))}
        </DrinkList>
      ) : (
        <p className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] text-lounge-muted">
          {favs && !q ? "No favorites yet. Tap the star on a drink to add it here." : "No drinks match that."}
        </p>
      )}

      <div className={`grid gap-2.5 ${kind === "cocktail" ? "grid-cols-2" : "grid-cols-1"}`}>
        {kind === "cocktail" ? (
          <Link
            href="/recipes/inspire"
            className="flex h-12 items-center justify-center gap-1.5 rounded-full border border-lounge-gold text-[16px] font-semibold whitespace-nowrap text-lounge-gold"
          >
            <Icon name="sparkle" size={18} />
            Inspire Me
          </Link>
        ) : null}
        <Link
          href="/recipes/new"
          className="flex h-12 items-center justify-center gap-1.5 rounded-full border border-dashed border-lounge-line text-[16px] font-semibold whitespace-nowrap text-lounge-gold"
        >
          <Icon name="plus" size={18} />
          {kind === "mocktail" ? "Add a Mocktail" : "Add a Recipe"}
        </Link>
      </div>
    </div>
  );
}
