import { and, asc, eq, ne, sql } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { glasses, ICE, INGREDIENT_CATEGORIES, ingredients, METHODS, recipeIngredients, recipes, RIMS, SOURCE_TYPES, UNITS, type SourceType } from "./db/schema";
import { drinkStrength, isMocktail, type Method, type Strength, type Unit } from "@/lib/drink";
import { parseTastes, type TasteKey } from "@/lib/tastes";
import { titleCase } from "@/lib/title-case";

const db = (d?: Db) => d ?? getDb().db;

export type RecipeLine = {
  ingredientId: number;
  name: string;
  category: string;
  abv: number;
  inStock: boolean;
  low: boolean;
  amount: number | null;
  unit: Unit;
  optional: boolean;
  note: string | null;
  /** How many tracked bottles of it we have. */
  bottles: number;
  /** Set when a swap stands in for the recipe's own ingredient. */
  swappedFrom: { id: number; name: string } | null;
};

export type RecipeSummary = {
  id: number;
  name: string;
  family: string | null;
  tastes: TasteKey[];
  glassIcon: string | null;
  photo: string | null;
  favorite: boolean;
  strength: Strength;
  /** Alcohol-free (see isMocktail): shown under Mocktails, not Cocktails. */
  mocktail: boolean;
  /** The first two ingredient names, for the list. */
  lineup: string;
  /** Required ingredients we don't have. */
  missing: number;
  /** Lower-case text to search: name, family, tags and every ingredient. */
  search: string;
};

export type Recipe = {
  id: number;
  name: string;
  method: Method;
  ice: string;
  rim: string;
  rimNote: string | null;
  garnish: string | null;
  steps: string[];
  notes: string | null;
  about: string | null;
  sourceType: SourceType | null;
  source: string | null;
  sourceUrl: string | null;
  family: string | null;
  tags: string | null;
  tastes: TasteKey[];
  photo: string | null;
  favorite: boolean;
  glass: { name: string; icon: string; owned: boolean; photo: string | null } | null;
  lines: RecipeLine[];
  strength: Strength;
  mocktail: boolean;
};

function linesByRecipe(d?: Db): Map<number, RecipeLine[]> {
  const rows = db(d)
    .select({
      recipeId: recipeIngredients.recipeId,
      ingredientId: ingredients.id,
      name: ingredients.name,
      category: ingredients.category,
      abv: ingredients.abv,
      inStock: ingredients.inStock,
      low: ingredients.low,
      amount: recipeIngredients.amount,
      unit: recipeIngredients.unit,
      optional: recipeIngredients.optional,
      note: recipeIngredients.note,
      bottles: sql<number>`(select count(*) from bottles b where b.ingredient_id = ${ingredients.id})`,
    })
    .from(recipeIngredients)
    .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .orderBy(asc(recipeIngredients.recipeId), asc(recipeIngredients.sortOrder))
    .all();
  const map = new Map<number, RecipeLine[]>();
  for (const { recipeId, ...line } of rows) {
    const list = map.get(recipeId) ?? [];
    list.push({ ...line, swappedFrom: null });
    map.set(recipeId, list);
  }
  return map;
}

/** Every recipe, A to Z. */
export function listRecipes(d?: Db): RecipeSummary[] {
  const lines = linesByRecipe(d);
  return db(d)
    .select({
      id: recipes.id,
      name: recipes.name,
      method: recipes.method,
      family: recipes.family,
      tags: recipes.tags,
      tastes: recipes.tastes,
      photo: recipes.photo,
      favorite: recipes.favorite,
      glassIcon: glasses.icon,
    })
    .from(recipes)
    .leftJoin(glasses, eq(glasses.id, recipes.glassId))
    .orderBy(asc(recipes.name))
    .all()
    .map((r) => {
      const ls = lines.get(r.id) ?? [];
      return {
        id: r.id,
        name: r.name,
        family: r.family,
        tastes: parseTastes(r.tastes),
        glassIcon: r.glassIcon,
        photo: r.photo,
        favorite: r.favorite,
        strength: drinkStrength(ls, r.method),
        mocktail: isMocktail(ls),
        lineup: ls
          .filter((l) => !l.optional && l.category !== "garnish")
          .slice(0, 2)
          .map((l) => l.name)
          .join(" · "),
        missing: ls.filter((l) => !l.optional && !l.inStock).length,
        search: [r.name, r.family, r.tags, r.tastes, ...ls.map((l) => l.name)].join(" ").toLowerCase(),
      };
    });
}

export function getRecipe(id: number, d?: Db): Recipe | null {
  const r = db(d).select().from(recipes).where(eq(recipes.id, id)).get();
  if (!r) return null;
  const glass = r.glassId
    ? (db(d)
        .select({ name: glasses.name, icon: glasses.icon, owned: glasses.owned, photo: glasses.photo })
        .from(glasses)
        .where(eq(glasses.id, r.glassId))
        .get() ?? null)
    : null;
  const lines = linesByRecipe(d).get(id) ?? [];
  return {
    id: r.id,
    name: r.name,
    method: r.method,
    ice: r.ice,
    rim: r.rim,
    rimNote: r.rimNote,
    garnish: r.garnish,
    steps: (r.instructions ?? "").split("\n").filter((s) => s.trim()),
    notes: r.notes,
    about: r.about,
    sourceType: r.sourceType,
    source: r.source,
    sourceUrl: r.sourceUrl,
    family: r.family,
    tags: r.tags,
    tastes: parseTastes(r.tastes),
    photo: r.photo,
    favorite: r.favorite,
    glass,
    lines,
    strength: drinkStrength(lines, r.method),
    mocktail: isMocktail(lines),
  };
}

/** The recipe with swaps standing in for some ingredients; strength is worked out again. */
export function applySwaps(r: Recipe, pairs: { fromId: number; toId: number }[], d?: Db): Recipe {
  if (!pairs.length) return r;
  const present = new Set(r.lines.map((l) => l.ingredientId));
  const lines = r.lines.map((l) => {
    const pair = pairs.find((p) => p.fromId === l.ingredientId);
    if (!pair || present.has(pair.toId)) return l;
    const sub = db(d)
      .select({
        name: ingredients.name,
        category: ingredients.category,
        abv: ingredients.abv,
        inStock: ingredients.inStock,
        low: ingredients.low,
        bottles: sql<number>`(select count(*) from bottles b where b.ingredient_id = ${ingredients.id})`,
      })
      .from(ingredients)
      .where(eq(ingredients.id, pair.toId))
      .get();
    if (!sub) return l;
    present.add(pair.toId);
    return { ...l, ...sub, ingredientId: pair.toId, swappedFrom: { id: l.ingredientId, name: l.name } };
  });
  return { ...r, lines, strength: drinkStrength(lines, r.method) };
}

export function setFavorite(id: number, favorite: boolean, d?: Db): void {
  db(d).update(recipes).set({ favorite }).where(eq(recipes.id, id)).run();
}

export type LineInput = {
  name: string;
  amount: number | null;
  unit: Unit;
  optional: boolean;
  note: string | null;
  /** Only used when the ingredient is new to the bar. */
  category: (typeof INGREDIENT_CATEGORIES)[number];
  abv: number;
};

export type RecipeInput = {
  name: string;
  glassId: number | null;
  method: Method;
  ice: (typeof ICE)[number];
  rim: (typeof RIMS)[number];
  rimNote: string | null;
  garnish: string | null;
  family: string | null;
  tastes: TasteKey[];
  steps: string[];
  about: string | null;
  sourceType: SourceType | null;
  source: string | null;
  sourceUrl: string | null;
  notes: string | null;
};

/** A pasted link: http(s) only, else nothing. "youtu.be/x" gets https:// added. */
export function cleanUrl(v: unknown): string | null {
  if (typeof v !== "string" || !v.trim()) return null;
  let raw = v.trim();
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".")) return null;
    const out = u.toString();
    return out.length <= 500 ? out : null;
  } catch {
    return null;
  }
}

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim().replace(/\s+/g, " ");
  return t ? t.slice(0, max) : null;
};
const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/** Checks and tidies what the form sends. Returns a plain-language problem when something's off. */
export function cleanRecipe(raw: unknown): { ok: true; recipe: RecipeInput; lines: LineInput[] } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Nothing to save." };
  const r = raw as Record<string, unknown>;
  const rawName = text(r.name, 60);
  if (!rawName) return { ok: false, error: "Give the drink a name." };
  const name = titleCase(rawName);
  const rawLines = Array.isArray(r.lines) ? r.lines.slice(0, 20) : [];
  const lines: LineInput[] = [];
  const seen = new Set<string>();
  for (const l of rawLines as Record<string, unknown>[]) {
    const typed = text(l?.name, 60);
    if (!typed) continue;
    const lineName = titleCase(typed);
    const key = lineName.toLowerCase();
    if (seen.has(key)) return { ok: false, error: `${lineName} is listed twice.` };
    seen.add(key);
    const amount = l.amount == null ? null : Number(l.amount);
    if (amount != null && !(Number.isFinite(amount) && amount > 0 && amount <= 1000))
      return { ok: false, error: `Check the amount for ${lineName}.` };
    const abv = Number(l.abv ?? 0);
    lines.push({
      name: lineName,
      amount,
      unit: oneOf(UNITS, l.unit, "oz"),
      optional: l.optional === true,
      note: text(l.note, 40),
      category: oneOf(INGREDIENT_CATEGORIES, l.category, "other"),
      abv: Number.isFinite(abv) ? Math.min(100, Math.max(0, abv)) : 0,
    });
  }
  if (!lines.length) return { ok: false, error: "Add at least one ingredient." };
  const glassId = Number(r.glassId);
  return {
    ok: true,
    lines,
    recipe: {
      name,
      glassId: Number.isInteger(glassId) && glassId > 0 ? glassId : null,
      method: oneOf(METHODS, r.method, "shaken"),
      ice: oneOf(ICE, r.ice, "cubes"),
      rim: oneOf(RIMS, r.rim, "none"),
      rimNote: text(r.rimNote, 40),
      garnish: text(r.garnish, 60),
      family: text(r.family, 30),
      tastes: parseTastes(Array.isArray(r.tastes) ? r.tastes.join(",") : typeof r.tastes === "string" ? r.tastes : ""),
      steps: (Array.isArray(r.steps) ? r.steps : [])
        .map((st) => text(st, 300))
        .filter((st): st is string => Boolean(st))
        .slice(0, 12),
      about: typeof r.about === "string" && r.about.trim() ? r.about.trim().slice(0, 800) : null,
      sourceType: (SOURCE_TYPES as readonly string[]).includes(r.sourceType as string) ? (r.sourceType as SourceType) : null,
      source: text(r.source, 80),
      sourceUrl: cleanUrl(r.sourceUrl),
      notes: typeof r.notes === "string" && r.notes.trim() ? r.notes.trim().slice(0, 800) : null,
    },
  };
}

/**
 * Saves a new recipe (no id) or replaces an existing one's details and ingredients.
 * Ingredients we don't have yet are added to the bar, marked out of stock.
 */
export function saveRecipe(
  id: number | null,
  recipe: RecipeInput,
  lines: LineInput[],
  addedBy: number | null,
  d?: Db,
): { ok: true; id: number } | { ok: false; error: string } {
  const conn = db(d);
  const clash = conn
    .select({ id: recipes.id })
    .from(recipes)
    .where(id ? and(sql`lower(${recipes.name}) = lower(${recipe.name})`, ne(recipes.id, id)) : sql`lower(${recipes.name}) = lower(${recipe.name})`)
    .get();
  if (clash) return { ok: false, error: `There's already a drink called ${recipe.name}.` };
  if (id && !conn.select({ id: recipes.id }).from(recipes).where(eq(recipes.id, id)).get()) return { ok: false, error: "That recipe is gone." };
  if (recipe.glassId && !conn.select({ id: glasses.id }).from(glasses).where(eq(glasses.id, recipe.glassId)).get()) recipe.glassId = null;

  const values = {
    name: recipe.name,
    glassId: recipe.glassId,
    method: recipe.method,
    ice: recipe.ice,
    rim: recipe.rim,
    rimNote: recipe.rim === "none" ? null : recipe.rimNote,
    garnish: recipe.garnish,
    family: recipe.family,
    tastes: recipe.tastes.length ? recipe.tastes.join(",") : null,
    instructions: recipe.steps.join("\n"),
    about: recipe.about,
    sourceType: recipe.sourceType,
    source: recipe.source,
    sourceUrl: recipe.sourceUrl,
    notes: recipe.notes,
  };
  const savedId = conn.transaction((tx) => {
    const rid = id
      ? (tx.update(recipes).set(values).where(eq(recipes.id, id)).run(), id)
      : tx.insert(recipes).values({ ...values, addedBy }).returning({ id: recipes.id }).get().id;
    tx.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, rid)).run();
    lines.forEach((l, i) => {
      let ing = tx
        .select({ id: ingredients.id })
        .from(ingredients)
        .where(sql`lower(${ingredients.name}) = lower(${l.name})`)
        .get();
      ing ??= tx
        .insert(ingredients)
        .values({ name: l.name, category: l.category, abv: l.abv })
        .returning({ id: ingredients.id })
        .get();
      tx.insert(recipeIngredients)
        .values({ recipeId: rid, ingredientId: ing.id, amount: l.amount, unit: l.unit, optional: l.optional, note: l.note, sortOrder: i })
        .run();
    });
    return rid;
  });
  return { ok: true, id: savedId };
}

/** Removes a recipe and its tasting log. Returns its photo key so the files can go too. */
export function deleteRecipe(id: number, d?: Db): { found: boolean; photo: string | null } {
  const row = db(d).select({ photo: recipes.photo }).from(recipes).where(eq(recipes.id, id)).get();
  if (!row) return { found: false, photo: null };
  db(d).delete(recipes).where(eq(recipes.id, id)).run();
  return { found: true, photo: row.photo };
}

/** Everything the edit form needs to pick from. */
export function recipeFormOptions(d?: Db) {
  return {
    glasses: db(d).select({ id: glasses.id, name: glasses.name, icon: glasses.icon, owned: glasses.owned }).from(glasses).orderBy(asc(glasses.id)).all(),
    ingredients: db(d)
      .select({ name: ingredients.name, category: ingredients.category, abv: ingredients.abv, inStock: ingredients.inStock })
      .from(ingredients)
      .orderBy(asc(ingredients.name))
      .all(),
  };
}

/** The raw fields of one recipe, for the edit form. */
export function recipeForEdit(id: number, d?: Db) {
  const r = getRecipe(id, d);
  if (!r) return null;
  const row = db(d).select({ glassId: recipes.glassId }).from(recipes).where(eq(recipes.id, id)).get();
  return {
    id: r.id,
    name: r.name,
    glassId: row?.glassId ?? null,
    method: r.method,
    ice: r.ice,
    rim: r.rim,
    rimNote: r.rimNote,
    garnish: r.garnish,
    family: r.family,
    tastes: r.tastes,
    steps: r.steps,
    about: r.about,
    sourceType: r.sourceType,
    source: r.source,
    sourceUrl: r.sourceUrl,
    notes: r.notes,
    lines: r.lines.map((l) => ({ name: l.name, amount: l.amount, unit: l.unit, optional: l.optional, note: l.note })),
  };
}

/** Sets (or clears) a drink's one photo; returns the old key so its files can be removed. */
export function getRecipePhoto(id: number, d?: Db): string | null {
  return db(d).select({ photo: recipes.photo }).from(recipes).where(eq(recipes.id, id)).get()?.photo ?? null;
}

export function setRecipePhoto(id: number, photo: string | null, d?: Db): { found: boolean; old: string | null } {
  const row = db(d).select({ photo: recipes.photo }).from(recipes).where(eq(recipes.id, id)).get();
  if (!row) return { found: false, old: null };
  db(d).update(recipes).set({ photo }).where(eq(recipes.id, id)).run();
  return { found: true, old: row.photo };
}

/** When a photo was taken, from its key ("d12-<time in base 36><4 hex>"). */
export function photoTime(key: string): number {
  const stamp = key.split("-")[1] ?? "";
  return parseInt(stamp.slice(0, -4), 36) || 0;
}

/** Every drink with a photo, newest photo first. */
export function gallery(d?: Db): { id: number; name: string; photo: string }[] {
  return db(d)
    .select({ id: recipes.id, name: recipes.name, photo: recipes.photo })
    .from(recipes)
    .all()
    .filter((r): r is { id: number; name: string; photo: string } => Boolean(r.photo))
    .sort((a, b) => photoTime(b.photo) - photoTime(a.photo));
}
