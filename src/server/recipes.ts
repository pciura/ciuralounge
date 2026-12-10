import { asc, eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { glasses, ingredients, recipeIngredients, recipes } from "./db/schema";
import { drinkStrength, type Method, type Strength, type Unit } from "@/lib/drink";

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
};

export type RecipeSummary = {
  id: number;
  name: string;
  family: string | null;
  glassIcon: string | null;
  photo: string | null;
  favorite: boolean;
  strength: Strength;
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
  family: string | null;
  tags: string | null;
  photo: string | null;
  favorite: boolean;
  glass: { name: string; icon: string; owned: boolean; photo: string | null } | null;
  lines: RecipeLine[];
  strength: Strength;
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
    })
    .from(recipeIngredients)
    .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .orderBy(asc(recipeIngredients.recipeId), asc(recipeIngredients.sortOrder))
    .all();
  const map = new Map<number, RecipeLine[]>();
  for (const { recipeId, ...line } of rows) {
    const list = map.get(recipeId) ?? [];
    list.push(line);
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
        glassIcon: r.glassIcon,
        photo: r.photo,
        favorite: r.favorite,
        strength: drinkStrength(ls, r.method),
        lineup: ls
          .filter((l) => !l.optional && l.category !== "garnish")
          .slice(0, 2)
          .map((l) => l.name)
          .join(" · "),
        missing: ls.filter((l) => !l.optional && !l.inStock).length,
        search: [r.name, r.family, r.tags, ...ls.map((l) => l.name)].join(" ").toLowerCase(),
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
    family: r.family,
    tags: r.tags,
    photo: r.photo,
    favorite: r.favorite,
    glass,
    lines,
    strength: drinkStrength(lines, r.method),
  };
}

export function setFavorite(id: number, favorite: boolean, d?: Db): void {
  db(d).update(recipes).set({ favorite }).where(eq(recipes.id, id)).run();
}
