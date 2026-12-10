import { eq, isNotNull } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { glasses, ingredients, preps, recipeIngredients, recipes } from "./db/schema";
import { availability } from "./makeable";

const db = (d?: Db) => d ?? getDb().db;

export type ShopItem = {
  id: number;
  name: string;
  category: string;
  /** Drinks that become makeable with just this (they're one bottle away for it). */
  unlocks: string[];
  /** Every drink that uses it. */
  usedIn: number;
  /** A swap we have that already covers it, if any. */
  coveredBy: string | null;
  /** When we make it ourselves: the house recipe to open instead of buying. */
  prepSlug: string | null;
};

export type ShoppingList = {
  buy: ShopItem[];
  make: ShopItem[];
  low: ShopItem[];
  glasses: { id: number; name: string; icon: string; drinks: string[] }[];
};

/**
 * What to buy: out-of-stock ingredients our drinks need, the ones that unlock the most drinks first;
 * house-made ones (syrups, super juice) are listed as batches to make; then what's running low,
 * and glasses our drinks call for that we don't own yet.
 */
export function shoppingList(d?: Db): ShoppingList {
  const conn = db(d);
  const all = availability(d);
  const lines = conn
    .select({ recipeId: recipeIngredients.recipeId, id: ingredients.id, name: ingredients.name, category: ingredients.category, inStock: ingredients.inStock, low: ingredients.low })
    .from(recipeIngredients)
    .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .where(eq(recipeIngredients.optional, false))
    .all();
  const prepOf = new Map(
    conn
      .select({ ingredientId: preps.ingredientId, slug: preps.slug })
      .from(preps)
      .where(isNotNull(preps.ingredientId))
      .all()
      .map((p) => [p.ingredientId!, p.slug]),
  );

  const items = new Map<number, ShopItem & { inStock: boolean; low: boolean }>();
  for (const l of lines) {
    const it = items.get(l.id) ?? { id: l.id, name: l.name, category: l.category, inStock: l.inStock, low: l.low, unlocks: [], usedIn: 0, coveredBy: null, prepSlug: prepOf.get(l.id) ?? null };
    it.usedIn += 1;
    items.set(l.id, it);
  }
  for (const a of all) {
    if (a.status === "oneAway") items.get(a.missing[0]!.id)?.unlocks.push(a.recipe.name);
    for (const s of a.swaps) {
      const it = items.get(s.fromId);
      if (it && !it.coveredBy) it.coveredBy = s.toName;
    }
  }
  const rank = (a: ShopItem, b: ShopItem) =>
    b.unlocks.length - a.unlocks.length || Number(Boolean(a.coveredBy)) - Number(Boolean(b.coveredBy)) || b.usedIn - a.usedIn || a.name.localeCompare(b.name);
  const strip = (i: ShopItem): ShopItem => ({ id: i.id, name: i.name, category: i.category, unlocks: i.unlocks, usedIn: i.usedIn, coveredBy: i.coveredBy, prepSlug: i.prepSlug });
  const values = [...items.values()];
  const missing = values.filter((i) => !i.inStock);

  const usedGlass = new Map<number, string[]>();
  for (const r of conn.select({ name: recipes.name, glassId: recipes.glassId }).from(recipes).all()) {
    if (r.glassId) usedGlass.set(r.glassId, [...(usedGlass.get(r.glassId) ?? []), r.name]);
  }
  const glassList = conn
    .select({ id: glasses.id, name: glasses.name, icon: glasses.icon, owned: glasses.owned })
    .from(glasses)
    .all()
    .filter((g) => !g.owned && usedGlass.has(g.id))
    .map((g) => ({ id: g.id, name: g.name, icon: g.icon, drinks: usedGlass.get(g.id)!.sort() }))
    .sort((a, b) => b.drinks.length - a.drinks.length || a.name.localeCompare(b.name));

  return {
    buy: missing.filter((i) => !i.prepSlug).sort(rank).map(strip),
    make: missing.filter((i) => i.prepSlug).sort(rank).map(strip),
    low: values.filter((i) => i.inStock && i.low).sort(rank).map(strip),
    glasses: glassList,
  };
}
