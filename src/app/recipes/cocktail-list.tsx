"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { glassIcon, Icon } from "@/components/icons";
import { photoSrc } from "@/lib/photo-upload";
import type { RecipeSummary } from "@/server/recipes";
import { StrengthBadge } from "@/components/strength-badge";

/** All our cocktails, with a search box and a Favorites filter. */
export function CocktailList({ recipes }: { recipes: RecipeSummary[] }) {
  const [query, setQuery] = useState("");
  const [favs, setFavs] = useState(false);
  const q = useDeferredValue(query.trim().toLowerCase());
  const shown = recipes.filter((r) => (!favs || r.favorite) && (!q || q.split(/\s+/).every((w) => r.search.includes(w))));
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

      {shown.length ? (
        <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
          {shown.map((r) => (
            <li key={r.id} className="border-b border-lounge-line last:border-b-0">
              <Link href={`/recipes/${r.id}`} className="flex min-h-[72px] items-center gap-3 py-2.5 pr-3 pl-3">
                <span className="relative flex size-12 flex-none items-center justify-center overflow-hidden rounded-full border border-lounge-line text-lounge-gold">
                  {r.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- pre-sized thumbnails
                    <img src={photoSrc(r.photo, "th")} alt="" width={48} height={48} className="size-full object-cover" />
                  ) : (
                    <Icon name={glassIcon(r.glassIcon)} size={26} />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-display text-[17px] font-semibold text-lounge-text">{r.name}</span>
                    {r.favorite ? (
                      <span className="flex-none text-lounge-gold" aria-label="Favorite">
                        <Icon name="star" size={13} filled />
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate text-[13px] text-lounge-muted">{r.lineup}</span>
                </span>
                <StrengthBadge label={r.strength.label} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] text-lounge-muted">
          {favs && !q ? "No favorites yet. Tap the star on a drink to add it here." : "No drinks match that."}
        </p>
      )}

      <Link
        href="/recipes/new"
        className="flex h-12 items-center justify-center gap-1.5 rounded-full border border-dashed border-lounge-line text-[16px] font-semibold text-lounge-gold"
      >
        <Icon name="plus" size={18} />
        Add a recipe
      </Link>
    </div>
  );
}
