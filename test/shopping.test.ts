import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { findIngredientByName, setGlassOwned, setInStock, setLow, listGlasses } from "@/server/bar";
import { listPeople } from "@/server/people";
import { listRecipes } from "@/server/recipes";
import { shoppingList } from "@/server/shopping";
import { becauseYouLiked, similarTo } from "@/server/suggest";
import { logTasting } from "@/server/tastings";

let db: Db;
const id = (name: string) => findIngredientByName(name, db)!.id;
const stock = (...names: string[]) => names.forEach((n) => setInStock(id(n), true, db));
const recipe = (name: string) => listRecipes(db).find((r) => r.name === name)!.id;

beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("shopping list", () => {
  it("puts the bottle that unlocks the most drinks first and sends house-made ones to 'make'", () => {
    stock("Gin", "Campari", "Rye Whiskey", "Bourbon", "Angostura Bitters", "Demerara Syrup");
    const list = shoppingList(db);
    expect(list.buy[0]!.name).toBe("Sweet Vermouth");
    expect(list.buy[0]!.unlocks.sort()).toEqual(["Manhattan", "Negroni"]);
    expect(list.buy.map((i) => i.name)).not.toContain("Simple Syrup");
    expect(list.make.map((i) => i.name)).toEqual(expect.arrayContaining(["Simple Syrup", "Lime Juice"]));
    expect(list.make.find((i) => i.name === "Lime Juice")!.prepSlug).toBe("pseudo-lime-juice");
  });

  it("notes when a swap already covers something, and lists low bottles", () => {
    stock("Vodka");
    setLow(id("Vodka"), true, db);
    const list = shoppingList(db);
    expect(list.buy.find((i) => i.name === "Blanco Tequila")!.coveredBy).toBe("Vodka");
    expect(list.low.map((i) => i.name)).toEqual(["Vodka"]);
  });

  it("suggests glasses our drinks use that we don't own", () => {
    for (const g of listGlasses(db)) setGlassOwned(g.id, g.name !== "Martini", db);
    expect(shoppingList(db).glasses.map((g) => [g.name, g.drinks])).toEqual([["Martini", ["Cosmopolitan"]]]);
  });
});

describe("suggestions", () => {
  it("finds similar drinks, ones we can make first", () => {
    const names = similarTo(recipe("Daiquiri"), 4, db).map((s) => s.a.recipe.name);
    expect(names).toContain("Mojito");
    expect(names).not.toContain("Daiquiri");
    stock("Gin", "Lemon Juice", "Simple Syrup", "Champagne");
    expect(similarTo(recipe("Lemon Drop"), 4, db)[0]!.a.recipe.name).toBe("French 75");
  });

  it("suggests drinks like the ones we rated 4 or more, that we can make", () => {
    const [paul] = listPeople(db);
    expect(becauseYouLiked(3, db)).toEqual([]);
    logTasting({ recipeId: recipe("Daiquiri"), madeBy: paul!.id, ratedBy: paul!.id, madeOn: "2026-12-09", stars: 5, note: null }, db);
    stock("White Rum", "Lime Juice", "Simple Syrup", "Fresh Mint", "Soda Water");
    const s = becauseYouLiked(3, db);
    expect(s.map((x) => x.a.recipe.name)).toContain("Mojito");
    expect(s[0]!.reason).toBe("Like the Daiquiri");
  });
});
