import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { addIngredient, listBar, listGlasses, setGlassOwned, setInStock, setLow } from "@/server/bar";
import { STARTER_GLASSES, STARTER_INGREDIENTS } from "@/server/db/seed-data";

let db: Db;
const find = (name: string) => listBar(db).flatMap((g) => g.items).find((i) => i.name === name)!;

beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("bar", () => {
  it("starts with the starter bottles and glasses, all out of stock", () => {
    const all = listBar(db).flatMap((g) => g.items);
    // Plus the syrups the house recipes make that aren't in the starter list.
    expect(all).toHaveLength(STARTER_INGREDIENTS.length + 4 + 8); // + 4 from preps, + 8 from the mocktails
    expect(all.every((i) => !i.inStock && !i.low)).toBe(true);
    expect(listGlasses(db)).toHaveLength(STARTER_GLASSES.length);
  });

  it("groups by category in a fixed order, A to Z inside", () => {
    const groups = listBar(db);
    expect(groups[0]!.label).toBe("Spirits");
    const names = groups[0]!.items.map((i) => i.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("marking low puts it in stock; marking out clears low", () => {
    const vodka = find("Vodka");
    setLow(vodka.id, true, db);
    expect(find("Vodka")).toMatchObject({ inStock: true, low: true });
    setInStock(vodka.id, false, db);
    expect(find("Vodka")).toMatchObject({ inStock: false, low: false });
  });

  it("adds a new bottle in stock and refuses duplicates and bad input", () => {
    expect(addIngredient({ name: "  Mezcal ", category: "spirit", abv: 42 }, db)).toMatchObject({ ok: true });
    expect(find("Mezcal")).toMatchObject({ inStock: true, abv: 42 });
    expect(addIngredient({ name: "mezcal", category: "spirit", abv: null }, db).ok).toBe(false);
    expect(addIngredient({ name: "", category: "spirit", abv: null }, db).ok).toBe(false);
    expect(addIngredient({ name: "X", category: "nope", abv: null }, db).ok).toBe(false);
    expect(addIngredient({ name: "Y", category: "spirit", abv: 140 }, db).ok).toBe(false);
  });

  it("does not re-seed once there is data", () => {
    const rocks = listGlasses(db).find((g) => g.name === "Rocks")!;
    setGlassOwned(rocks.id, true, db);
    expect(listGlasses(db).find((g) => g.name === "Rocks")!.owned).toBe(true);
  });
});
