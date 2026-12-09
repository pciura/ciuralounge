import { asc, eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { glasses, ingredients, INGREDIENT_CATEGORIES } from "./db/schema";

export type Category = (typeof INGREDIENT_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  spirit: "Spirits",
  liqueur: "Liqueurs",
  wine: "Wine & vermouth",
  bitters: "Bitters",
  syrup: "Syrups",
  juice: "Juices",
  mixer: "Mixers",
  garnish: "Garnishes & rims",
  other: "Other",
};

export type BarItem = { id: number; name: string; abv: number; inStock: boolean; low: boolean };

const db = (d?: Db) => d ?? getDb().db;

/** Every ingredient, grouped by category in a fixed order, A to Z within each. */
export function listBar(d?: Db): { category: Category; label: string; items: BarItem[] }[] {
  const rows = db(d)
    .select({
      id: ingredients.id,
      name: ingredients.name,
      category: ingredients.category,
      abv: ingredients.abv,
      inStock: ingredients.inStock,
      low: ingredients.low,
    })
    .from(ingredients)
    .orderBy(asc(ingredients.name))
    .all();
  return INGREDIENT_CATEGORIES.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    items: rows.filter((r) => r.category === category),
  })).filter((g) => g.items.length > 0);
}

/** Marks an ingredient in stock or out. Out of stock also clears "running low". */
export function setInStock(id: number, inStock: boolean, d?: Db): void {
  db(d)
    .update(ingredients)
    .set(inStock ? { inStock } : { inStock, low: false })
    .where(eq(ingredients.id, id))
    .run();
}

/** Flags an ingredient as running low (it stays in stock). */
export function setLow(id: number, low: boolean, d?: Db): void {
  db(d)
    .update(ingredients)
    .set(low ? { low, inStock: true } : { low })
    .where(eq(ingredients.id, id))
    .run();
}

export type AddResult = { ok: true } | { ok: false; error: string };

/** Adds a bottle (in stock). Names are unique, ignoring case and spaces at the ends. */
export function addIngredient(
  input: { name: string; category: string; abv: number | null },
  d?: Db,
): AddResult {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "Give it a name." };
  if (name.length > 60) return { ok: false, error: "That name is too long." };
  if (!(INGREDIENT_CATEGORIES as readonly string[]).includes(input.category))
    return { ok: false, error: "Pick a category." };
  const abv = input.abv ?? 0;
  if (!(abv >= 0 && abv <= 100)) return { ok: false, error: "Strength must be 0 to 100%." };
  const exists = db(d)
    .select({ id: ingredients.id, name: ingredients.name })
    .from(ingredients)
    .all()
    .some((r) => r.name.toLowerCase() === name.toLowerCase());
  if (exists) return { ok: false, error: `${name} is already on the list.` };
  db(d)
    .insert(ingredients)
    .values({ name, category: input.category as Category, abv, inStock: true })
    .run();
  return { ok: true };
}

export type GlassItem = { id: number; name: string; icon: string; owned: boolean };

export function listGlasses(d?: Db): GlassItem[] {
  return db(d)
    .select({ id: glasses.id, name: glasses.name, icon: glasses.icon, owned: glasses.owned })
    .from(glasses)
    .orderBy(asc(glasses.id))
    .all();
}

export function setGlassOwned(id: number, owned: boolean, d?: Db): void {
  db(d).update(glasses).set({ owned }).where(eq(glasses.id, id)).run();
}
