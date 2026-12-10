import { eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { ingredients, recipeIngredients } from "./db/schema";
import { availability, type Availability } from "./makeable";
import { averages } from "./tastings";

const db = (d?: Db) => d ?? getDb().db;

type Profile = { family: string | null; base: Set<number>; all: Set<number> };

/** What each drink is made of: its spirits (the "base") and every main ingredient. */
function profiles(d?: Db): Map<number, Profile> {
  const rows = db(d)
    .select({ recipeId: recipeIngredients.recipeId, id: ingredients.id, category: ingredients.category })
    .from(recipeIngredients)
    .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .all();
  const map = new Map<number, Profile>();
  for (const r of rows) {
    const p = map.get(r.recipeId) ?? { family: null, base: new Set<number>(), all: new Set<number>() };
    if (r.category === "spirit") p.base.add(r.id);
    if (r.category !== "garnish" && r.category !== "other") p.all.add(r.id);
    map.set(r.recipeId, p);
  }
  return map;
}

/** How alike two drinks are: same base spirit counts most, then family, then shared ingredients. */
function score(a: Profile, b: Profile): number {
  let s = 0;
  for (const x of a.base) if (b.base.has(x)) s += 3;
  if (a.family && a.family === b.family) s += 2;
  for (const x of a.all) if (b.all.has(x) && !a.base.has(x)) s += 1;
  return s;
}

export type Suggestion = { a: Availability; reason: string };

const canMake = (a: Availability) => a.status === "ready" || a.status === "swap";

/** "You might also like": similar drinks of the same kind (cocktail or mocktail), ones we can make tonight first. */
export function similarTo(recipeId: number, limit = 4, d?: Db): Suggestion[] {
  const all = availability(d);
  const prof = profiles(d);
  for (const a of all) {
    const p = prof.get(a.recipe.id);
    if (p) p.family = a.recipe.family;
  }
  const me = prof.get(recipeId);
  const mine = all.find((a) => a.recipe.id === recipeId);
  if (!me || !mine) return [];
  // Mocktails only suggest mocktails, and cocktails only cocktails.
  return all
    .filter((a) => a.recipe.id !== recipeId && a.recipe.mocktail === mine.recipe.mocktail)
    .map((a) => ({ a, s: score(me, prof.get(a.recipe.id) ?? { family: null, base: new Set(), all: new Set() }) }))
    .filter((x) => x.s >= 2)
    .sort((x, y) => Number(canMake(y.a)) - Number(canMake(x.a)) || y.s - x.s || x.a.recipe.name.localeCompare(y.a.recipe.name))
    .slice(0, limit)
    .map(({ a }) => ({ a, reason: canMake(a) ? (a.status === "ready" ? "Ready now" : `With ${a.swaps.map((s) => s.toName).join(" + ")}`) : a.recipe.lineup }));
}

/** For the home screen: drinks like the ones either of us rated 4 stars or more, that we haven't rated yet. */
export function becauseYouLiked(limit = 3, d?: Db): Suggestion[] {
  const avgs = averages(d);
  const loved = [...avgs.entries()].filter(([, list]) => list.some((x) => x.stars >= 4)).map(([id]) => id);
  if (!loved.length) return [];
  const all = availability(d);
  const byId = new Map(all.map((a) => [a.recipe.id, a]));
  const seen = new Set<number>(avgs.keys());
  const out: Suggestion[] = [];
  for (const id of loved) {
    for (const s of similarTo(id, 6, d)) {
      if (out.length >= limit) return out;
      if (seen.has(s.a.recipe.id) || !canMake(s.a)) continue;
      seen.add(s.a.recipe.id);
      out.push({ a: s.a, reason: `Like the ${byId.get(id)?.recipe.name ?? "one you loved"}` });
    }
  }
  return out;
}
