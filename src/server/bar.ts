import { titleCase } from "@/lib/title-case";
import { asc, eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { bottles, glasses, ingredients, INGREDIENT_CATEGORIES } from "./db/schema";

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

export type BottleItem = { id: number; brand: string | null; photo: string | null; low: boolean };

export type BarItem = {
  id: number;
  name: string;
  abv: number;
  inStock: boolean;
  low: boolean;
  bottles: BottleItem[];
};

const db = (d?: Db) => d ?? getDb().db;

/** Every ingredient, grouped by category in a fixed order, A to Z within each, with its bottles. */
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
  const byIngredient = new Map<number, BottleItem[]>();
  for (const b of db(d).select().from(bottles).orderBy(asc(bottles.id)).all()) {
    const list = byIngredient.get(b.ingredientId) ?? [];
    list.push({ id: b.id, brand: b.brand, photo: b.photo, low: b.low });
    byIngredient.set(b.ingredientId, list);
  }
  return INGREDIENT_CATEGORIES.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    items: rows
      .filter((r) => r.category === category)
      .map((r) => ({
        id: r.id,
        name: r.name,
        abv: r.abv,
        inStock: r.inStock,
        low: r.low,
        bottles: byIngredient.get(r.id) ?? [],
      })),
  })).filter((g) => g.items.length > 0);
}

const bottlesOf = (ingredientId: number, d?: Db) =>
  db(d).select().from(bottles).where(eq(bottles.ingredientId, ingredientId)).all();

/** Brings an ingredient's stock flags in line with its bottles (if it has any tracked). */
function syncFromBottles(ingredientId: number, d?: Db, { noneLeftMeansOut = false } = {}): void {
  const list = bottlesOf(ingredientId, d);
  if (list.length === 0) {
    if (noneLeftMeansOut) db(d).update(ingredients).set({ inStock: false, low: false }).where(eq(ingredients.id, ingredientId)).run();
    return;
  }
  db(d)
    .update(ingredients)
    .set({ inStock: true, low: list.every((b) => b.low) })
    .where(eq(ingredients.id, ingredientId))
    .run();
}

/** Marks an ingredient in stock or out. Out of stock also clears "running low". */
export function setInStock(id: number, inStock: boolean, d?: Db): void {
  db(d)
    .update(ingredients)
    .set(inStock ? { inStock } : { inStock, low: false })
    .where(eq(ingredients.id, id))
    .run();
}

/** Flags an ingredient as running low (it stays in stock). With one bottle, that bottle is low. */
export function setLow(id: number, low: boolean, d?: Db): void {
  const list = bottlesOf(id, d);
  if (list.length === 1) db(d).update(bottles).set({ low }).where(eq(bottles.id, list[0]!.id)).run();
  db(d)
    .update(ingredients)
    .set(low ? { low, inStock: true } : { low })
    .where(eq(ingredients.id, id))
    .run();
}

export type AddResult = { ok: true; id: number } | { ok: false; error: string };

/** Adds a bar ingredient (in stock). Names are unique, ignoring case and spaces at the ends. */
export function addIngredient(
  input: { name: string; category: string; abv: number | null },
  d?: Db,
): AddResult {
  const name = titleCase(input.name.trim().replace(/\s+/g, " "));
  if (!name) return { ok: false, error: "Give it a name." };
  if (name.length > 60) return { ok: false, error: "That name is too long." };
  if (!(INGREDIENT_CATEGORIES as readonly string[]).includes(input.category))
    return { ok: false, error: "Pick a category." };
  const abv = input.abv ?? 0;
  if (!(abv >= 0 && abv <= 100)) return { ok: false, error: "Strength must be 0 to 100%." };
  if (findIngredientByName(name, d)) return { ok: false, error: `${name} is already on the list.` };
  const row = db(d)
    .insert(ingredients)
    .values({ name, category: input.category as Category, abv, inStock: true })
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

/** Puts a new bottle on the shelf for an ingredient. Returns the bottle id, or null if no such ingredient. */
export function addBottle(ingredientId: number, input: { brand?: string | null; photo?: string | null }, d?: Db): number | null {
  const exists = db(d).select({ id: ingredients.id }).from(ingredients).where(eq(ingredients.id, ingredientId)).get();
  if (!exists) return null;
  const id = db(d)
    .insert(bottles)
    .values({ ingredientId, brand: cleanBrand(input.brand), photo: input.photo ?? null })
    .returning({ id: bottles.id })
    .get().id;
  syncFromBottles(ingredientId, d);
  return id;
}

/** A bottle is finished (or gone): removes it and returns its photo key so the files can go too. */
export function finishBottle(bottleId: number, d?: Db): { found: boolean; photo: string | null } {
  const b = db(d).select().from(bottles).where(eq(bottles.id, bottleId)).get();
  if (!b) return { found: false, photo: null };
  db(d).delete(bottles).where(eq(bottles.id, bottleId)).run();
  syncFromBottles(b.ingredientId, d, { noneLeftMeansOut: true });
  return { found: true, photo: b.photo };
}

export function setBottleLow(bottleId: number, low: boolean, d?: Db): void {
  const b = db(d).select().from(bottles).where(eq(bottles.id, bottleId)).get();
  if (!b) return;
  db(d).update(bottles).set({ low }).where(eq(bottles.id, bottleId)).run();
  syncFromBottles(b.ingredientId, d);
}

/** Sets (or clears) a bottle's photo and returns the old photo key so its files can be removed. */
export function setBottlePhoto(bottleId: number, photo: string | null, d?: Db): { found: boolean; old: string | null } {
  const row = db(d).select({ photo: bottles.photo }).from(bottles).where(eq(bottles.id, bottleId)).get();
  if (!row) return { found: false, old: null };
  db(d).update(bottles).set({ photo }).where(eq(bottles.id, bottleId)).run();
  return { found: true, old: row.photo };
}

/**
 * Saves a bottle from the photo sheet:
 * - `replaceBottleId`: it's a new photo of a bottle we already track (brand updated)
 * - `matchId`: another bottle of an ingredient on our list
 * - neither: a new ingredient with its first bottle
 */
export function saveBottle(
  input: {
    matchId: number | null;
    replaceBottleId?: number | null;
    name: string;
    category: string;
    abv: number | null;
    brand: string | null;
  },
  d?: Db,
): { ok: true; ingredientId: number; bottleId: number } | { ok: false; error: string } {
  const abv = input.abv;
  if (abv != null && !(abv >= 0 && abv <= 100)) return { ok: false, error: "Strength must be 0 to 100%." };

  if (input.replaceBottleId) {
    const b = db(d).select().from(bottles).where(eq(bottles.id, input.replaceBottleId)).get();
    if (!b) return { ok: false, error: "That bottle is no longer on the shelf." };
    const brand = cleanBrand(input.brand);
    if (brand) db(d).update(bottles).set({ brand }).where(eq(bottles.id, b.id)).run();
    return { ok: true, ingredientId: b.ingredientId, bottleId: b.id };
  }

  let ingredientId: number;
  if (input.matchId != null) {
    const current = db(d).select().from(ingredients).where(eq(ingredients.id, input.matchId)).get();
    if (!current) return { ok: false, error: "That bottle is no longer on the list." };
    ingredientId = current.id;
    if (abv != null && abv > 0) db(d).update(ingredients).set({ abv }).where(eq(ingredients.id, ingredientId)).run();
  } else {
    const r = addIngredient(input, d);
    if (!r.ok) return r;
    ingredientId = r.id;
  }
  const bottleId = addBottle(ingredientId, { brand: input.brand }, d)!;
  return { ok: true, ingredientId, bottleId };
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

/**
 * "I'm out of this": the ingredient goes out of stock. Any tracked bottles count as finished
 * (same as Finished in the Bar). Returns their photo keys so the files can be removed.
 */
export function markOut(ingredientId: number, d?: Db): { found: boolean; photos: string[] } {
  const ing = db(d).select({ id: ingredients.id }).from(ingredients).where(eq(ingredients.id, ingredientId)).get();
  if (!ing) return { found: false, photos: [] };
  const photos = bottlesOf(ingredientId, d)
    .map((b) => b.photo)
    .filter((p): p is string => Boolean(p));
  db(d).delete(bottles).where(eq(bottles.ingredientId, ingredientId)).run();
  setInStock(ingredientId, false, d);
  return { found: true, photos };
}
