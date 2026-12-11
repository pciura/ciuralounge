import { describe, expect, it } from "vitest";
import { openDb } from "@/server/db";
import { getRecipe, listRecipes } from "@/server/recipes";
import { garnishGuides } from "@/lib/garnish";
import { VIDEO_RECIPES } from "@/server/db/video-recipes";
import * as t from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { seedIfEmpty } from "@/server/db/seed";

/** Our bar as it is: an install from before these recipes existed. */
function existingBar() {
  const { db } = openDb(":memory:");
  db.delete(t.settings).where(eq(t.settings.key, "video_recipes_seeded")).run();
  seedIfEmpty(db);
  return db;
}

describe("Anders Erickson and Steve the Bartender recipes", () => {
  it("adds all 11 with their video, history, notes and a garnish guide", () => {
    const db = existingBar();
    const all = listRecipes(db);
    for (const v of VIDEO_RECIPES) {
      const row = all.find((r) => r.name === v.name);
      expect(row, v.name).toBeTruthy();
      const r = getRecipe(row!.id, db)!;
      expect(r.sourceType).toBe("video");
      expect(r.sourceUrl).toMatch(/^https:\/\/youtu\.be\/.{11}$/);
      expect(r.source).toMatch(/Anders Erickson|Steve the Bartender/);
      expect(r.about && r.notes && r.garnish).toBeTruthy();
      expect(r.glass, v.name).not.toBeNull();
      expect(r.lines.length).toBe(v.items.length);
      expect(r.mocktail).toBe(false);
    }
    // Zombie: all its new ingredients exist, with real ABVs for the spirits.
    const abv = (n: string) => db.select().from(t.ingredients).where(eq(t.ingredients.name, n)).get()?.abv;
    expect(abv("Overproof Demerara Rum")).toBe(75.5);
    expect(abv("Islay Scotch")).toBe(43);
    // House syrups and swaps.
    expect(db.select().from(t.preps).all().map((p) => p.slug)).toEqual(expect.arrayContaining(["cinnamon-syrup", "honey-ginger-syrup"]));
    expect(db.select().from(t.substitutes).all().length).toBeGreaterThan(30);
    // Each garnish has a guide except the Penicillin's candied ginger.
    const unguided = VIDEO_RECIPES.filter((v) => garnishGuides(v.garnish).length === 0).map((v) => v.name);
    expect(unguided).toEqual(["Penicillin"]);
  });

  it("adds them only once, and a new install starts with just the starters", () => {
    const db = existingBar();
    const n = listRecipes(db).length;
    seedIfEmpty(db);
    expect(listRecipes(db).length).toBe(n);
    expect(listRecipes(openDb(":memory:").db).length).toBe(n - VIDEO_RECIPES.length);
  });
});
