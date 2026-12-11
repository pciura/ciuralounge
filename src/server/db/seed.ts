import { sql } from "drizzle-orm";
import type { Db } from "./index";
import { glasses, ingredients, prepItems, preps, recipeIngredients, recipes, settings, substitutes, users } from "./schema";
import { STARTER_MOCKTAILS } from "./mocktail-data";
import { titleCase } from "@/lib/title-case";
import { STARTER_PREPS, type StarterPrep } from "./prep-data";
import { STARTER_RECIPES, type StarterRecipe } from "./recipe-data";
import { STARTER_SWAPS } from "./swap-data";
import { VIDEO_PREPS, VIDEO_RECIPES, VIDEO_SWAPS } from "./video-recipes";
import { STARTER_GLASSES, STARTER_INGREDIENTS } from "./seed-data";

/**
 * Fills each starter list the very first time only (when its table is empty),
 * so anything deleted later never comes back.
 */
export function seedIfEmpty(db: Db): void {
  const count = (t: typeof ingredients | typeof glasses | typeof preps | typeof recipes | typeof substitutes | typeof users) =>
    db.select({ n: sql<number>`count(*)` }).from(t).get()?.n ?? 0;
  db.transaction((tx) => {
    const fresh = count(recipes) === 0;
    if (count(ingredients) === 0) tx.insert(ingredients).values(STARTER_INGREDIENTS).run();
    if (count(glasses) === 0) tx.insert(glasses).values(STARTER_GLASSES).run();
    if (count(preps) === 0) seedPreps(tx as unknown as Db);
    if (count(recipes) === 0) seedRecipes(tx as unknown as Db, STARTER_RECIPES);
    seedMocktailsOnce(tx as unknown as Db);
    titleCaseNamesOnce(tx as unknown as Db);
    if (count(substitutes) === 0) seedSwaps(tx as unknown as Db);
    // Later additions for our own bar; a brand-new install starts with just the starters.
    if (fresh) markDone(tx as unknown as Db, "video_recipes_seeded");
    else seedVideoRecipesOnce(tx as unknown as Db);
    if (count(users) === 0)
      tx.insert(users)
        .values([
          { name: "Paul", avatarColor: "#D1AE68", role: "bartender" },
          { name: "Flendy", avatarColor: "#D98C9A" },
        ])
        .run();
  });
}

function markDone(db: Db, key: string): void {
  db.insert(settings).values({ key, value: "skipped: new install" }).onConflictDoNothing().run();
}

function ingredientIds(db: Db): Map<string, number> {
  return new Map(
    db
      .select({ id: ingredients.id, name: ingredients.name })
      .from(ingredients)
      .all()
      .map((r) => [r.name.toLowerCase(), r.id]),
  );
}

/**
 * Paul asked (2026-12-10) for names in Title Case: "Blanco tequila" → "Blanco Tequila".
 * Done once for everything already saved; new names are title-cased as they're saved.
 * A name whose new spelling is already taken is left as it is.
 */
function titleCaseNamesOnce(db: Db): void {
  if (db.select().from(settings).where(sql`${settings.key} = 'names_titlecased'`).get()) return;
  for (const table of [ingredients, glasses, preps, recipes] as const) {
    const rows = db.select({ id: table.id, name: table.name }).from(table).all();
    const taken = new Set(rows.map((r) => r.name));
    for (const r of rows) {
      const name = titleCase(r.name);
      if (name === r.name || taken.has(name)) continue;
      db.update(table).set({ name }).where(sql`${table.id} = ${r.id}`).run();
      taken.add(name);
    }
  }
  db.insert(settings).values({ key: "names_titlecased", value: new Date().toISOString() }).run();
}

/**
 * The starter mocktails arrived after the first install, so they're added once
 * (remembered in settings), skipping any name we already have. Deleting one later
 * never brings it back.
 */
function seedMocktailsOnce(db: Db): void {
  const done = db.select().from(settings).where(sql`${settings.key} = 'mocktails_seeded'`).get();
  if (done) return;
  const have = new Set(db.select({ name: recipes.name }).from(recipes).all().map((r) => r.name.toLowerCase()));
  seedRecipes(db, STARTER_MOCKTAILS.filter((r) => !have.has(r.name.toLowerCase())));
  db.insert(settings).values({ key: "mocktails_seeded", value: new Date().toISOString() }).run();
}

/** Starter recipes. Ingredients are matched by name; any we don't have yet are added out of stock. */
function seedRecipes(db: Db, list: StarterRecipe[]): void {
  const existing = ingredientIds(db);
  const glassIds = new Map(db.select({ id: glasses.id, name: glasses.name }).from(glasses).all().map((g) => [g.name.toLowerCase(), g.id]));
  for (const r of list) {
    const recipeId = db
      .insert(recipes)
      .values({
        name: r.name,
        glassId: glassIds.get(r.glass.toLowerCase()) ?? null,
        method: r.method,
        ice: r.ice,
        rim: r.rim,
        rimNote: r.rimNote ?? null,
        garnish: r.garnish,
        instructions: r.steps.join("\n"),
        about: r.about,
        notes: r.notes ?? null,
        sourceType: r.sourceType ?? null,
        source: r.source ?? null,
        sourceUrl: r.sourceUrl ?? null,
        family: r.family,
        tags: r.tags,
        tastes: r.tastes,
      })
      .returning({ id: recipes.id })
      .get().id;
    db.insert(recipeIngredients)
      .values(
        r.items.map((it, i) => {
          let ingredientId = existing.get(it.name.toLowerCase());
          if (ingredientId === undefined) {
            ingredientId = db
              .insert(ingredients)
              .values({ name: it.name, category: it.category ?? "other", abv: it.abv ?? 0 })
              .returning({ id: ingredients.id })
              .get().id;
            existing.set(it.name.toLowerCase(), ingredientId);
          }
          return {
            recipeId,
            ingredientId,
            amount: it.amount,
            unit: it.unit,
            optional: it.optional ?? false,
            note: it.note ?? null,
            sortOrder: i,
          };
        }),
      )
      .run();
  }
}

/**
 * Paul's picks from Anders Erickson and Steve the Bartender (2026-12-11): 11 recipes, two house
 * syrups and swaps for the new ingredients. Added once; anything already there (by name) is skipped.
 */
function seedVideoRecipesOnce(db: Db): void {
  if (db.select().from(settings).where(sql`${settings.key} = 'video_recipes_seeded'`).get()) return;
  const have = new Set(db.select({ name: recipes.name }).from(recipes).all().map((r) => r.name.toLowerCase()));
  const slugs = new Set(db.select({ slug: preps.slug }).from(preps).all().map((p) => p.slug));
  const prepCount = db.select({ n: sql<number>`count(*)` }).from(preps).get()?.n ?? 0;
  seedPreps(db, VIDEO_PREPS.filter((p) => !slugs.has(p.slug)), prepCount);
  seedRecipes(db, VIDEO_RECIPES.filter((r) => !have.has(r.name.toLowerCase())));
  const ids = ingredientIds(db);
  const pairs = new Set(db.select().from(substitutes).all().map((s) => `${s.ingredientId}>${s.substituteId}`));
  for (const [from, to, note] of VIDEO_SWAPS) {
    const a = ids.get(from.toLowerCase());
    const b = ids.get(to.toLowerCase());
    if (!a || !b || pairs.has(`${a}>${b}`)) continue;
    db.insert(substitutes).values({ ingredientId: a, substituteId: b, note }).run();
    pairs.add(`${a}>${b}`);
  }
  db.insert(settings).values({ key: "video_recipes_seeded", value: new Date().toISOString() }).run();
}

/** Built-in swap pairs, matched by name. */
function seedSwaps(db: Db): void {
  const ids = ingredientIds(db);
  const rows = STARTER_SWAPS.flatMap(([from, to, note]) => {
    const a = ids.get(from.toLowerCase());
    const b = ids.get(to.toLowerCase());
    return a && b ? [{ ingredientId: a, substituteId: b, note }] : [];
  });
  if (rows.length) db.insert(substitutes).values(rows).run();
}

function seedPreps(db: Db, list: StarterPrep[] = STARTER_PREPS, firstSort = 0): void {
  const existing = ingredientIds(db);
  list.forEach((p, i) => {
    let ingredientId = existing.get(p.makes.name.toLowerCase());
    if (ingredientId === undefined) {
      ingredientId = db
        .insert(ingredients)
        .values({ name: p.makes.name, category: p.makes.category, abv: 0 })
        .returning({ id: ingredients.id })
        .get().id;
      existing.set(p.makes.name.toLowerCase(), ingredientId);
    }
    const prepId = db
      .insert(preps)
      .values({
        slug: p.slug,
        name: p.name,
        summary: p.summary,
        ingredientId,
        yieldMl: p.yieldMl,
        method: p.method.join("\n"),
        keepsDays: p.keepsDays,
        notes: p.notes ?? null,
        source: p.source ?? null,
        sourceUrl: p.sourceUrl ?? null,
        fillsBottle: p.fillsBottle ?? true,
        sortOrder: firstSort + i,
      })
      .returning({ id: preps.id })
      .get().id;
    db.insert(prepItems)
      .values(
        p.items.map((it, j) => ({
          prepId,
          label: it.label,
          amount: it.amount,
          measure: it.measure,
          gramsPerCup: it.gramsPerCup ?? null,
          note: it.note ?? null,
          sortOrder: j,
        })),
      )
      .run();
  });
}
