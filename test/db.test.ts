import { describe, expect, it } from "vitest";
import { openDb } from "@/server/db";

describe("database", () => {
  it("creates every table from the migrations", () => {
    const { sqlite } = openDb(":memory:");
    const tables = sqlite
      .prepare("select name from sqlite_master where type = 'table' and name not like '\\_\\_%' escape '\\' and name not like 'sqlite_%' order by name")
      .all()
      .map((r) => (r as { name: string }).name);
    expect(tables).toEqual([
      "bottles",
      "glasses",
      "ingredients",
      "prep_items",
      "preps",
      "ratings",
      "recipe_ingredients",
      "recipes",
      "settings",
      "substitutes",
      "tastings",
      "users",
    ]);
  });

  it("turns on foreign keys", () => {
    const { sqlite } = openDb(":memory:");
    expect(sqlite.pragma("foreign_keys", { simple: true })).toBe(1);
  });
});
