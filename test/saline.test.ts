import { describe, expect, it } from "vitest";
import { openDb } from "@/server/db";
import { getRecipe, listRecipes } from "@/server/recipes";
import { salineHelps } from "@/lib/drink";

const base = { rim: "none", rimNote: null, family: null, tastes: [] as string[], lines: [{ name: "Gin" }] };

describe("saline tip", () => {
  it("shows for citrus, sour and tiki drinks", () => {
    expect(salineHelps({ ...base, lines: [{ name: "Gin" }, { name: "Lime Juice" }] })).toBe(true);
    expect(salineHelps({ ...base, tastes: ["sour"] })).toBe(true);
    expect(salineHelps({ ...base, family: "Tiki" })).toBe(true);
  });
  it("stays off for stirred drinks, salt rims and drinks that already use saline", () => {
    expect(salineHelps(base)).toBe(false);
    expect(salineHelps({ ...base, rim: "salt", lines: [{ name: "Lime Juice" }] })).toBe(false);
    expect(salineHelps({ ...base, rim: "other", rimNote: "Tajín", lines: [{ name: "Lime Juice" }] })).toBe(false);
    expect(salineHelps({ ...base, lines: [{ name: "Lime Juice" }, { name: "Saline Solution" }] })).toBe(false);
  });
  it("picks the right starter drinks", () => {
    const { db } = openDb(":memory:");
    const helps = (name: string) => {
      const r = getRecipe(listRecipes(db).find((x) => x.name === name)!.id, db)!;
      return salineHelps(r);
    };
    expect(helps("Daiquiri")).toBe(true);
    expect(helps("Mai Tai")).toBe(true);
    expect(helps("Negroni")).toBe(false);
    expect(helps("Old Fashioned")).toBe(false);
  });
});
