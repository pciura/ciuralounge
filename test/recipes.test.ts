import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { setInStock } from "@/server/bar";
import { getRecipe, listRecipes, setFavorite } from "@/server/recipes";
import { STARTER_RECIPES } from "@/server/db/recipe-data";
import { ingredients } from "@/server/db/schema";
import { drinkStrength, formatMeasure, rimText, standardDrinksText } from "@/lib/drink";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("starter classics", () => {
  it("seeds all 15, A to Z, each with a glass, steps and history", () => {
    const list = listRecipes(db);
    expect(list).toHaveLength(15);
    expect(list.map((r) => r.name)).toEqual([...STARTER_RECIPES.map((r) => r.name)].sort());
    for (const s of list) {
      const r = getRecipe(s.id, db)!;
      expect(r.glass, r.name).not.toBeNull();
      expect(r.steps.length, r.name).toBeGreaterThan(0);
      expect(r.about, r.name).toBeTruthy();
      expect(r.lines.length, r.name).toBe(STARTER_RECIPES.find((x) => x.name === r.name)!.items.length);
    }
  });

  it("uses the bar's ingredients without adding duplicates", () => {
    const names = db.select({ name: ingredients.name }).from(ingredients).all().map((r) => r.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    for (const r of STARTER_RECIPES) for (const it of r.items) expect(names).toContain(it.name.toLowerCase());
  });

  it("knows what's missing from the bar", () => {
    const negroni = () => listRecipes(db).find((r) => r.name === "Negroni")!;
    expect(negroni().missing).toBe(3);
    const ids = getRecipe(negroni().id, db)!.lines.map((l) => l.ingredientId);
    ids.forEach((id) => setInStock(id, true, db));
    expect(negroni().missing).toBe(0);
    expect(getRecipe(negroni().id, db)!.lines.every((l) => l.inStock)).toBe(true);
  });

  it("does not count optional egg white as missing", () => {
    const sour = getRecipe(listRecipes(db).find((r) => r.name === "Whiskey Sour")!.id, db)!;
    expect(sour.lines.find((l) => l.name === "Egg white")!.optional).toBe(true);
    expect(listRecipes(db).find((r) => r.name === "Whiskey Sour")!.missing).toBe(3);
  });

  it("keeps favorites", () => {
    const id = listRecipes(db)[0]!.id;
    setFavorite(id, true, db);
    expect(getRecipe(id, db)!.favorite).toBe(true);
  });

  it("finds drinks by ingredient", () => {
    const tequila = listRecipes(db).filter((r) => r.search.includes("tequila")).map((r) => r.name);
    expect(tequila).toEqual(["Margarita", "Paloma"]);
  });
});

describe("bar measures", () => {
  it("reads like a jigger in oz and ml", () => {
    expect(formatMeasure(0.75, "oz", 1, "oz").amount).toBe("¾ oz");
    expect(formatMeasure(1.5, "oz", 1, "oz").amount).toBe("1½ oz");
    expect(formatMeasure(0.75, "oz", 1, "ml").amount).toBe("22.5 ml");
    expect(formatMeasure(2, "oz", 1, "ml").amount).toBe("60 ml");
    expect(formatMeasure(0.25, "oz", 1, "ml").amount).toBe("7.5 ml");
  });

  it("scales for a round", () => {
    expect(formatMeasure(0.75, "oz", 4, "oz").amount).toBe("3 oz");
    expect(formatMeasure(0.25, "oz", 2, "oz").amount).toBe("½ oz");
    expect(formatMeasure(2, "dash", 1, "oz").amount).toBe("2 dashes");
    expect(formatMeasure(1, "dash", 1, "oz").amount).toBe("1 dash");
    expect(formatMeasure(8, "each", 2, "oz").amount).toBe("16");
    expect(formatMeasure(4, "top", 1, "oz")).toEqual({ amount: "Top", detail: "about 4 oz" });
    expect(formatMeasure(4, "top", 2, "ml")).toEqual({ amount: "Top", detail: "about 240 ml" });
  });

  it("writes rims plainly", () => {
    expect(rimText("salt", "half rim")).toBe("Salt, half rim");
    expect(rimText("none", null)).toBe("No rim");
  });
});

describe("strength", () => {
  it("works out ABV after dilution and standard drinks", () => {
    const negroni = drinkStrength(
      [
        { amount: 1, unit: "oz", abv: 40 },
        { amount: 1, unit: "oz", abv: 24 },
        { amount: 1, unit: "oz", abv: 16 },
      ],
      "stirred",
    );
    expect(negroni.abv).toBeCloseTo(80 / 3 / 1.22, 1);
    expect(negroni.label).toBe("Strong");
    expect(negroni.standardDrinks).toBeCloseTo((29.57 * 0.8 * 0.789) / 14, 2);
    const spritz = drinkStrength(
      [
        { amount: 3, unit: "oz", abv: 11 },
        { amount: 2, unit: "oz", abv: 11 },
        { amount: 1, unit: "oz", abv: 0 },
      ],
      "built",
    );
    expect(spritz.label).toBe("Light");
    expect(standardDrinksText(1.33)).toBe("1⅓ standard drinks");
    expect(standardDrinksText(1)).toBe("1 standard drink");
  });

  it("gives each starter a strength label", () => {
    const labels = Object.fromEntries(listRecipes(db).map((r) => [r.name, r.strength.label]));
    expect(labels["Aperol Spritz"]).toBe("Light");
    expect(labels["Daiquiri"]).toBe("Medium");
    expect(labels["Manhattan"]).toBe("Strong");
  });
});
