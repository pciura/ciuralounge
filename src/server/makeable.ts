import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { ingredients, recipeIngredients, substitutes } from "./db/schema";
import { listRecipes, type RecipeSummary } from "./recipes";

const db = (d?: Db) => d ?? getDb().db;

export type SwapOption = { id: number; name: string; inStock: boolean; note: string | null };
export type UsedSwap = { fromId: number; fromName: string; toId: number; toName: string; note: string | null };

/** Every ingredient's swaps, best first (the order they were added). */
export function swapTable(d?: Db): Map<number, SwapOption[]> {
  const rows = db(d)
    .select({
      from: substitutes.ingredientId,
      id: ingredients.id,
      name: ingredients.name,
      inStock: ingredients.inStock,
      note: substitutes.note,
    })
    .from(substitutes)
    .innerJoin(ingredients, eq(ingredients.id, substitutes.substituteId))
    .orderBy(sql`${substitutes}.rowid`)
    .all();
  const map = new Map<number, SwapOption[]>();
  for (const { from, ...opt } of rows) {
    const list = map.get(from) ?? [];
    list.push(opt);
    map.set(from, list);
  }
  return map;
}

export type Availability = {
  recipe: RecipeSummary;
  /** ready: everything's in. swap: everything's in once swaps are used. oneAway: one bottle short. */
  status: "ready" | "swap" | "oneAway" | "more";
  swaps: UsedSwap[];
  /** Required ingredients we don't have and can't swap. */
  missing: { id: number; name: string }[];
};

/** Where every recipe stands against the bar right now. */
export function availability(d?: Db): Availability[] {
  const swaps = swapTable(d);
  const lines = db(d)
    .select({
      recipeId: recipeIngredients.recipeId,
      id: ingredients.id,
      name: ingredients.name,
      inStock: ingredients.inStock,
    })
    .from(recipeIngredients)
    .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .where(eq(recipeIngredients.optional, false))
    .orderBy(asc(recipeIngredients.sortOrder))
    .all();
  const byRecipe = new Map<number, typeof lines>();
  for (const l of lines) byRecipe.set(l.recipeId, [...(byRecipe.get(l.recipeId) ?? []), l]);
  return listRecipes(d).map((recipe) => {
    const used: UsedSwap[] = [];
    const missing: { id: number; name: string }[] = [];
    const inRecipe = new Set((byRecipe.get(recipe.id) ?? []).map((l) => l.id));
    for (const l of byRecipe.get(recipe.id) ?? []) {
      if (l.inStock) continue;
      // A swap must be on hand and not already in the drink (no vodka-for-gin in a drink with vodka).
      const sub = swaps.get(l.id)?.find((s) => s.inStock && !inRecipe.has(s.id));
      if (sub) used.push({ fromId: l.id, fromName: l.name, toId: sub.id, toName: sub.name, note: sub.note });
      else missing.push({ id: l.id, name: l.name });
    }
    const status = missing.length === 0 ? (used.length ? "swap" : "ready") : missing.length === 1 ? "oneAway" : "more";
    return { recipe, status, swaps: used, missing };
  });
}

/** One-bottle-away drinks grouped by the bottle that unlocks them, the most useful bottle first. */
export function oneBottleAway(list: Availability[]): { id: number; name: string; recipes: Availability[] }[] {
  const groups = new Map<number, { id: number; name: string; recipes: Availability[] }>();
  for (const a of list) {
    if (a.status !== "oneAway") continue;
    const m = a.missing[0]!;
    const g = groups.get(m.id) ?? { id: m.id, name: m.name, recipes: [] };
    g.recipes.push(a);
    groups.set(m.id, g);
  }
  return [...groups.values()].sort((a, b) => b.recipes.length - a.recipes.length || a.name.localeCompare(b.name));
}

/** "?swap=12-2,5-7" → valid from/to pairs (both real ingredients). */
export function parseSwapParam(param: string | undefined, d?: Db): { fromId: number; toId: number }[] {
  if (!param) return [];
  const pairs = param
    .split(",")
    .slice(0, 6)
    .map((p) => p.split("-").map(Number))
    .filter((p): p is [number, number] => p.length === 2 && p.every((n) => Number.isInteger(n) && n > 0) && p[0] !== p[1]);
  if (!pairs.length) return [];
  const known = new Set(db(d).select({ id: ingredients.id }).from(ingredients).all().map((r) => r.id));
  return pairs.filter(([a, b]) => known.has(a) && known.has(b)).map(([fromId, toId]) => ({ fromId, toId }));
}

export const swapParam = (swaps: { fromId: number; toId: number }[]) => swaps.map((s) => `${s.fromId}-${s.toId}`).join(",");

/**
 * Our own swap: "out of X, Y works". Updates the note if the pair exists. With
 * bothWays, also adds Y → X (keeping that pair's own note if it's already there).
 */
export function addSwap(
  input: { fromId: number; toId: number; note?: string | null; bothWays?: boolean },
  d?: Db,
): { ok: true } | { ok: false; error: string } {
  const { fromId, toId } = input;
  if (fromId === toId) return { ok: false, error: "Pick a different ingredient." };
  const found = db(d)
    .select({ id: ingredients.id })
    .from(ingredients)
    .where(sql`${ingredients.id} in (${fromId}, ${toId})`)
    .all();
  if (found.length !== 2) return { ok: false, error: "That ingredient isn't in the bar list." };
  const note = input.note?.trim().slice(0, 120) || null;
  db(d).transaction((tx) => {
    tx.insert(substitutes)
      .values({ ingredientId: fromId, substituteId: toId, note })
      .onConflictDoUpdate({ target: [substitutes.ingredientId, substitutes.substituteId], set: { note } })
      .run();
    if (input.bothWays) tx.insert(substitutes).values({ ingredientId: toId, substituteId: fromId, note: null }).onConflictDoNothing().run();
  });
  return { ok: true };
}

/** Removes one direction of a swap (built-in or our own). */
export function removeSwap(fromId: number, toId: number, d?: Db): boolean {
  return (
    db(d)
      .delete(substitutes)
      .where(and(eq(substitutes.ingredientId, fromId), eq(substitutes.substituteId, toId)))
      .run().changes > 0
  );
}

/** Every ingredient, A to Z, for the "Add a swap" picker. */
export function swapPickList(d?: Db): { id: number; name: string; category: string; inStock: boolean }[] {
  return db(d)
    .select({ id: ingredients.id, name: ingredients.name, category: ingredients.category, inStock: ingredients.inStock })
    .from(ingredients)
    .orderBy(asc(sql`lower(${ingredients.name})`))
    .all();
}
