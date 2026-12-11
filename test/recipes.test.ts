import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { setInStock } from "@/server/bar";
import { cleanRecipe, cleanUrl, deleteRecipe, getRecipe, listRecipes, recipeForEdit, saveRecipe, setFavorite } from "@/server/recipes";
import { STARTER_RECIPES } from "@/server/db/recipe-data";
import { STARTER_MOCKTAILS } from "@/server/db/mocktail-data";
import { recipes, settings } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { seedIfEmpty } from "@/server/db/seed";
import { similarTo } from "@/server/suggest";
import { ingredients } from "@/server/db/schema";
import { amountInput, drinkStrength, formatMeasure, parseAmount, rimText, standardDrinksText } from "@/lib/drink";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("starter classics", () => {
  it("seeds all 15, A to Z, each with a glass, steps and history", () => {
    const list = listRecipes(db).filter((r) => !r.mocktail);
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
    expect(sour.lines.find((l) => l.name === "Egg White")!.optional).toBe(true);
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

describe("typing amounts", () => {
  it("reads the ways people write measures", () => {
    expect(parseAmount("1½")).toBe(1.5);
    expect(parseAmount("1 ½")).toBe(1.5);
    expect(parseAmount("1 1/2")).toBe(1.5);
    expect(parseAmount("3/4")).toBe(0.75);
    expect(parseAmount("¾")).toBe(0.75);
    expect(parseAmount("0,75")).toBe(0.75);
    expect(parseAmount("8")).toBe(8);
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("a bit")).toBeUndefined();
    expect(parseAmount("1/0")).toBeUndefined();
    expect(amountInput(1.5)).toBe("1½");
    expect(amountInput(0.75)).toBe("¾");
    expect(amountInput(8)).toBe("8");
    expect(amountInput(0.6)).toBe("0.6");
  });
});

describe("adding and editing recipes", () => {
  const form = (over: Record<string, unknown> = {}) => ({
    name: "Paper Plane",
    glassId: 4,
    method: "shaken",
    ice: "none",
    rim: "none",
    rimNote: "ignored",
    garnish: "",
    family: "Sour",
    steps: ["Shake with ice.", "", "Strain into a coupe."],
    about: "",
    notes: "",
    lines: [
      { name: "bourbon", amount: 0.75, unit: "oz" },
      { name: "Aperol", amount: 0.75, unit: "oz" },
      { name: "Amaro Nonino", amount: 0.75, unit: "oz", category: "liqueur", abv: 35 },
      { name: "Lemon Juice", amount: 0.75, unit: "oz" },
      { name: "", amount: null, unit: "oz" },
    ],
    ...over,
  });

  it("saves a new drink and adds unknown ingredients to the bar, out of stock", () => {
    const c = cleanRecipe(form());
    if (!c.ok) throw new Error(c.error);
    const saved = saveRecipe(null, c.recipe, c.lines, null, db);
    if (!saved.ok) throw new Error(saved.error);
    const r = getRecipe(saved.id, db)!;
    expect(r.lines.map((l) => l.name)).toEqual(["Bourbon", "Aperol", "Amaro Nonino", "Lemon Juice"]);
    expect(r.steps).toEqual(["Shake with ice.", "Strain into a coupe."]);
    expect(r.rimNote).toBeNull();
    const amaro = r.lines.find((l) => l.name === "Amaro Nonino")!;
    expect([amaro.category, amaro.abv, amaro.inStock]).toEqual(["liqueur", 35, false]);
    expect(listRecipes(db)).toHaveLength(26);
  });

  it("keeps where a recipe came from, with a safe link", () => {
    const c = cleanRecipe(form({ name: "Paper Plane Two", sourceType: "video", source: "  Anders  Erickson ", sourceUrl: "youtu.be/abc123" }));
    if (!c.ok) throw new Error(c.error);
    const saved = saveRecipe(null, c.recipe, c.lines, null, db);
    if (!saved.ok) throw new Error(saved.error);
    const r = getRecipe(saved.id, db)!;
    expect([r.sourceType, r.source, r.sourceUrl]).toEqual(["video", "Anders Erickson", "https://youtu.be/abc123"]);
    expect(recipeForEdit(saved.id, db)).toMatchObject({ sourceType: "video", source: "Anders Erickson" });
    expect(cleanUrl("javascript:alert(1)")).toBeNull();
    expect(cleanUrl("not a link")).toBeNull();
    expect(cleanUrl("https://www.diffordsguide.com/cocktails/recipe/1")).toBe("https://www.diffordsguide.com/cocktails/recipe/1");
    const odd = cleanRecipe(form({ name: "Odd One", sourceType: "tiktok", source: "Mom" }));
    expect(odd.ok && odd.recipe.sourceType).toBeNull();
  });

  it("edits a classic in place and reorders its ingredients", () => {
    const negroni = listRecipes(db).find((r) => r.name === "Negroni")!;
    const edit = recipeForEdit(negroni.id, db)!;
    const c = cleanRecipe({ ...edit, lines: [...edit.lines].reverse(), garnish: "Orange slice" });
    if (!c.ok) throw new Error(c.error);
    expect(saveRecipe(negroni.id, c.recipe, c.lines, null, db).ok).toBe(true);
    const r = getRecipe(negroni.id, db)!;
    expect(r.lines.map((l) => l.name)).toEqual(["Sweet Vermouth", "Campari", "Gin"]);
    expect(r.garnish).toBe("Orange slice");
    expect(r.about).toContain("Florence");
  });

  it("refuses duplicates, missing names and empty drinks in plain words", () => {
    expect(cleanRecipe(form({ name: " " }))).toEqual({ ok: false, error: "Give the drink a name." });
    expect(cleanRecipe(form({ lines: [] }))).toEqual({ ok: false, error: "Add at least one ingredient." });
    const twice = cleanRecipe(form({ lines: [{ name: "Gin", amount: 1, unit: "oz" }, { name: "gin", amount: 1, unit: "oz" }] }));
    expect(twice).toEqual({ ok: false, error: "Gin is listed twice." });
    const c = cleanRecipe(form({ name: "negroni" }));
    if (!c.ok) throw new Error(c.error);
    expect(saveRecipe(null, c.recipe, c.lines, null, db)).toEqual({ ok: false, error: "There's already a drink called Negroni." });
  });

  it("deletes a recipe but keeps the bar", () => {
    const before = db.select({ id: ingredients.id }).from(ingredients).all().length;
    const id = listRecipes(db)[0]!.id;
    expect(deleteRecipe(id, db).found).toBe(true);
    expect(getRecipe(id, db)).toBeNull();
    expect(db.select({ id: ingredients.id }).from(ingredients).all().length).toBe(before);
    expect(deleteRecipe(id, db).found).toBe(false);
  });
});

describe("tastes", () => {
  it("gives every classic its taste notes and keeps edits", async () => {
    const { parseTastes } = await import("@/lib/tastes");
    expect(parseTastes("Fruity, sour, nonsense")).toEqual(["sour", "fruity"]);
    const list = listRecipes(db);
    expect(list.every((r) => r.tastes.length > 0)).toBe(true);
    const negroni = list.find((r) => r.name === "Negroni")!;
    expect(negroni.tastes).toEqual(["bitter", "boozy"]);
    const edit = recipeForEdit(negroni.id, db)!;
    const c = cleanRecipe({ ...edit, tastes: ["herbal", "bitter"] });
    if (!c.ok) throw new Error(c.error);
    saveRecipe(negroni.id, c.recipe, c.lines, null, db);
    expect(getRecipe(negroni.id, db)!.tastes).toEqual(["bitter", "herbal"]);
  });
});

describe("mocktails", () => {
  it("seeds the 10 starter mocktails, all alcohol-free", () => {
    const list = listRecipes(db).filter((r) => r.mocktail);
    expect(list.map((r) => r.name)).toEqual([...STARTER_MOCKTAILS.map((r) => r.name)].sort());
    for (const s of list) {
      expect(s.strength.label, s.name).toBe("Mocktail");
      const r = getRecipe(s.id, db)!;
      expect(r.glass, r.name).not.toBeNull();
      expect(r.lines.every((l) => l.abv === 0), r.name).toBe(true);
    }
    // And none of the classics counts as one.
    expect(listRecipes(db).filter((r) => !r.mocktail)).toHaveLength(STARTER_RECIPES.length);
  });

  it("are added once to an older database, never twice, and stay deleted", () => {
    const before = listRecipes(db).length;
    seedIfEmpty(db);
    expect(listRecipes(db)).toHaveLength(before);
    const shirley = listRecipes(db).find((r) => r.name === "Shirley Temple")!;
    deleteRecipe(shirley.id, db);
    seedIfEmpty(db);
    expect(listRecipes(db).some((r) => r.name === "Shirley Temple")).toBe(false);
    // An install from before mocktails existed: no flag yet, one of them already added by hand.
    db.delete(settings).where(eq(settings.key, "mocktails_seeded")).run();
    seedIfEmpty(db);
    expect(listRecipes(db).filter((r) => r.name === "Shirley Temple")).toHaveLength(1);
    expect(db.select().from(recipes).all().filter((r) => r.name === "Nojito")).toHaveLength(1);
  });

  it("only suggest other mocktails, and cocktails only suggest cocktails", () => {
    const list = listRecipes(db);
    const nojito = list.find((r) => r.name === "Nojito")!;
    const mojito = list.find((r) => r.name === "Mojito")!;
    const forNojito = similarTo(nojito.id, 10, db);
    expect(forNojito.length).toBeGreaterThan(0);
    expect(forNojito.every((s) => s.a.recipe.mocktail)).toBe(true);
    expect(similarTo(mojito.id, 10, db).some((s) => s.a.recipe.mocktail)).toBe(false);
  });

  it("any drink with bitters, even optional, is not a mocktail", () => {
    expect(drinkStrength([{ amount: 4, unit: "oz", abv: 0, category: "juice" }], "built").label).toBe("Mocktail");
    expect(
      drinkStrength(
        [
          { amount: 4, unit: "oz", abv: 0, category: "juice" },
          { amount: 2, unit: "dash", abv: 44.7, category: "bitters", optional: true },
        ],
        "built",
      ).label,
    ).toBe("Light");
    // A spirit typed in with no ABV still counts as alcohol.
    expect(drinkStrength([{ amount: 2, unit: "oz", abv: 0, category: "spirit" }], "shaken").label).not.toBe("Mocktail");
  });
});
