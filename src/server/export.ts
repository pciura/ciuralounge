import { getDb, type Db } from "./db";
import * as t from "./db/schema";

/** Bumped whenever the shape below changes. */
export const EXPORT_VERSION = 1;

/**
 * Everything we've entered, as plain JSON: the bar, bottles, glasses, recipes, house recipes,
 * swaps, tastings and ratings. Photos are referenced by key (the files live in /data/photos).
 * Left out: password hashes (unused) and the private calendar link.
 */
export function exportAll(d?: Db) {
  const db = d ?? getDb().db;
  return {
    app: "The Ciura's Cocktail Lounge",
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    people: db.select({ id: t.users.id, name: t.users.name, color: t.users.avatarColor }).from(t.users).all(),
    ingredients: db.select().from(t.ingredients).all(),
    bottles: db.select().from(t.bottles).all(),
    glasses: db.select().from(t.glasses).all(),
    recipes: db.select().from(t.recipes).all(),
    recipeIngredients: db.select().from(t.recipeIngredients).all(),
    swaps: db.select().from(t.substitutes).all(),
    tastings: db.select().from(t.tastings).all(),
    ratings: db.select().from(t.ratings).all(),
    houseRecipes: db.select().from(t.preps).all(),
    houseRecipeItems: db.select().from(t.prepItems).all(),
    storyPhotos: db.select().from(t.storyPhotos).all(),
    settings: db.select().from(t.settings).all().filter((s) => s.key !== "calendar_token"),
  };
}
