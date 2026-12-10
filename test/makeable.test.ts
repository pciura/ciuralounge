import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { addBottle, addIngredient, findIngredientByName, markOut, setInStock } from "@/server/bar";
import { applySwaps, getRecipe, listRecipes } from "@/server/recipes";
import { addSwap, availability, oneBottleAway, parseSwapParam, removeSwap, swapParam, swapPickList, swapTable } from "@/server/makeable";

let db: Db;
const id = (name: string) => findIngredientByName(name, db)!.id;
const stock = (...names: string[]) => names.forEach((n) => setInStock(id(n), true, db));
const status = (drink: string) => availability(db).find((a) => a.recipe.name === drink)!;

beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("what can we make", () => {
  it("seeds the built-in swaps both ways", () => {
    const t = swapTable(db);
    expect(t.get(id("Blanco tequila"))!.map((s) => s.name)).toEqual(["Vodka"]);
    expect(t.get(id("Lemon juice"))![0]!.name).toBe("Lime juice");
    expect(t.get(id("Simple syrup"))!.map((s) => s.name)).toContain("Rich simple syrup");
  });

  it("knows ready, with a swap, and one bottle away", () => {
    stock("Vodka", "Lime juice", "Cointreau", "Agave syrup");
    const marg = status("Margarita");
    expect(marg.status).toBe("swap");
    expect(marg.swaps).toEqual([expect.objectContaining({ fromName: "Blanco tequila", toName: "Vodka" })]);
    stock("Blanco tequila");
    expect(status("Margarita").status).toBe("ready");
    expect(status("Moscow Mule").status).toBe("oneAway");
    expect(status("Moscow Mule").missing.map((m) => m.name)).toEqual(["Ginger beer"]);
  });

  it("uses swaps that are on hand, but never one the drink already has", () => {
    stock("Gin", "Lemon juice", "Simple syrup", "Prosecco");
    expect(status("French 75").swaps.map((s) => s.toName)).toEqual(["Prosecco"]);
    stock("Rye whiskey", "Demerara syrup", "Angostura bitters");
    expect(status("Old Fashioned").swaps[0]!.toName).toBe("Rye whiskey");
    // Lemon Drop: no triple sec, so Cointreau stands in.
    stock("Cointreau", "Lemon juice", "Simple syrup", "Vodka");
    expect(status("Lemon Drop").swaps.map((s) => s.toName)).toEqual(["Cointreau"]);
    // Cosmopolitan already has Cointreau, so a triple sec swap can't point back at it.
    setInStock(id("Cointreau"), false, db);
    stock("Triple sec", "Citrus vodka", "Lime juice", "Cranberry juice");
    expect(status("Cosmopolitan").swaps.map((s) => s.toName)).toEqual(["Triple sec"]);
  });

  it("groups one-bottle-away drinks by the bottle that unlocks the most", () => {
    stock("Vodka", "Lime juice", "White rum", "Simple syrup", "Lemon juice", "Gin");
    const groups = oneBottleAway(availability(db));
    expect(groups.length).toBeGreaterThan(0);
    for (let i = 1; i < groups.length; i++) expect(groups[i - 1]!.recipes.length).toBeGreaterThanOrEqual(groups[i]!.recipes.length);
    expect(groups.find((g) => g.name === "Ginger beer")!.recipes.map((r) => r.recipe.name)).toContain("Moscow Mule");
  });

  it("applies a swap to the recipe card and its strength", () => {
    const marg = listRecipes(db).find((r) => r.name === "Margarita")!;
    const pairs = parseSwapParam(swapParam([{ fromId: id("Blanco tequila"), toId: id("Vodka") }]), db);
    const r = applySwaps(getRecipe(marg.id, db)!, pairs, db);
    expect(r.lines[0]!.name).toBe("Vodka");
    expect(r.lines[0]!.swappedFrom!.name).toBe("Blanco tequila");
    expect(parseSwapParam("abc,1-1,999-1", db)).toEqual([]);
  });

  it("marks an ingredient out, finishing its bottles", () => {
    const vodka = id("Vodka");
    addBottle(vodka, { brand: "Truman", photo: null }, db);
    addBottle(vodka, { brand: "Tito's", photo: "b1-abc" }, db);
    expect(markOut(vodka, db)).toEqual({ found: true, photos: ["b1-abc"] });
    expect(getRecipe(listRecipes(db).find((r) => r.name === "Moscow Mule")!.id, db)!.lines[0]).toMatchObject({ inStock: false, bottles: 0 });
  });
});

describe("our own swaps", () => {
  it("adds a swap both ways, updates its note, and removes one direction", () => {
    const d = openDb(":memory:").db;
    const ids = new Map(swapPickList(d).map((i) => [i.name, i.id]));
    const tequila = ids.get("Blanco tequila")!;
    const mezcal = addIngredient({ name: "Mezcal", category: "spirit", abv: 40 }, d);
    expect(mezcal.ok).toBe(true);
    const mez = swapPickList(d).find((i) => i.name === "Mezcal")!.id;
    expect(addSwap({ fromId: tequila, toId: mez, note: "Smoky", bothWays: true }, d)).toEqual({ ok: true });
    expect(swapTable(d).get(tequila)!.map((s) => s.name)).toContain("Mezcal");
    expect(swapTable(d).get(mez)!.map((s) => s.name)).toEqual(["Blanco tequila"]);
    addSwap({ fromId: tequila, toId: mez, note: "Smokier", bothWays: false }, d);
    expect(swapTable(d).get(tequila)!.find((s) => s.name === "Mezcal")!.note).toBe("Smokier");
    expect(removeSwap(mez, tequila, d)).toBe(true);
    expect(swapTable(d).get(mez)).toBeUndefined();
    expect(swapTable(d).get(tequila)!.some((s) => s.name === "Mezcal")).toBe(true);
  });

  it("refuses a swap with itself or an unknown ingredient", () => {
    const d = openDb(":memory:").db;
    const id = swapPickList(d)[0]!.id;
    expect(addSwap({ fromId: id, toId: id }, d).ok).toBe(false);
    expect(addSwap({ fromId: id, toId: 99999 }, d).ok).toBe(false);
  });
});
