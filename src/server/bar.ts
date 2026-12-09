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

export type BarItem = {
  id: number;
  name: string;
  abv: number;
  inStock: boolean;
  low: boolean;
  brand: string | null;
  photo: string | null;
};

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
      brand: ingredients.brand,
      photo: ingredients.photo,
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

export type AddResult = { ok: true; id: number } | { ok: false; error: string };

/** Adds a bottle (in stock). Names are unique, ignoring case and spaces at the ends. */
export function addIngredient(
  input: { name: string; category: string; abv: number | null; brand?: string | null },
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
  const row = db(d)
    .insert(ingredients)
    .values({ name, category: input.category as Category, abv, inStock: true, brand: cleanBrand(input.brand) })
    .returning({ id: ingredients.id })
    .get();
  return { ok: true, id: row.id };
}

const cleanBrand = (b: string | null | undefined) => {
  const v = (b ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  return v || null;
};

/** Finds an ingredient by name, ignoring case. */
export function findIngredientByName(name: string, d?: Db): { id: number; name: string } | undefined {
  const n = name.trim().toLowerCase();
  return db(d)
    .select({ id: ingredients.id, name: ingredients.name })
    .from(ingredients)
    .all()
    .find((r) => r.name.toLowerCase() === n);
}

export function ingredientNames(d?: Db): string[] {
  return db(d).select({ name: ingredients.name }).from(ingredients).orderBy(asc(ingredients.name)).all().map((r) => r.name);
}

/**
 * Saves a bottle from the photo sheet. With `matchId` it updates that bottle (brand, strength,
 * in stock); otherwise it adds a new one. Returns the bottle's id.
 */
export function saveBottle(
  input: { matchId: number | null; name: string; category: string; abv: number | null; brand: string | null },
  d?: Db,
): AddResult {
  if (input.matchId == null) return addIngredient(input, d);
  const current = db(d).select().from(ingredients).where(eq(ingredients.id, input.matchId)).get();
  if (!current) return { ok: false, error: "That bottle is no longer on the list." };
  const abv = input.abv;
  if (abv != null && !(abv >= 0 && abv <= 100)) return { ok: false, error: "Strength must be 0 to 100%." };
  db(d)
    .update(ingredients)
    .set({
      inStock: true,
      brand: cleanBrand(input.brand) ?? current.brand,
      ...(abv != null && abv > 0 ? { abv } : {}),
    })
    .where(eq(ingredients.id, current.id))
    .run();
  return { ok: true, id: current.id };
}

/** Sets (or clears) a bottle's photo and returns the old photo key so its files can be removed. */
export function setIngredientPhoto(id: number, photo: string | null, d?: Db): { found: boolean; old: string | null } {
  const row = db(d).select({ photo: ingredients.photo }).from(ingredients).where(eq(ingredients.id, id)).get();
  if (!row) return { found: false, old: null };
  // A new photo means we have the bottle.
  db(d)
    .update(ingredients)
    .set(photo ? { photo, inStock: true } : { photo: null })
    .where(eq(ingredients.id, id))
    .run();
  return { found: true, old: row.photo };
}

/** Sets (or clears) a glass's photo; a new photo also marks it owned. Returns the old key. */
export function setGlassPhoto(id: number, photo: string | null, d?: Db): { found: boolean; old: string | null } {
  const row = db(d).select({ photo: glasses.photo }).from(glasses).where(eq(glasses.id, id)).get();
  if (!row) return { found: false, old: null };
  db(d)
    .update(glasses)
    .set(photo ? { photo, owned: true } : { photo: null })
    .where(eq(glasses.id, id))
    .run();
  return { found: true, old: row.photo };
}

export type GlassItem = { id: number; name: string; icon: string; owned: boolean; photo: string | null };

export function listGlasses(d?: Db): GlassItem[] {
  return db(d)
    .select({ id: glasses.id, name: glasses.name, icon: glasses.icon, owned: glasses.owned, photo: glasses.photo })
    .from(glasses)
    .orderBy(asc(glasses.id))
    .all();
}

export function setGlassOwned(id: number, owned: boolean, d?: Db): void {
  db(d).update(glasses).set({ owned }).where(eq(glasses.id, id)).run();
}
