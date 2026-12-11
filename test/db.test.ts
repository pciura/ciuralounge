import { describe, expect, it } from "vitest";
import { openDb } from "@/server/db";
import { exportAll } from "@/server/export";
import { calendarToken } from "@/server/prep";
import { STARTER_RECIPES } from "@/server/db/recipe-data";
import { STARTER_MOCKTAILS } from "@/server/db/mocktail-data";

describe("database", () => {
  it("creates every table from the migrations", () => {
    const { sqlite } = openDb(":memory:");
    const tables = sqlite
      .prepare("select name from sqlite_master where type = 'table' and name not like '\\_\\_%' escape '\\' and name not like 'sqlite_%' order by name")
      .all()
      .map((r) => (r as { name: string }).name);
    expect(tables).toEqual([
      "bottles",
      "buying_guides",
      "drink_requests",
      "glasses",
      "ingredients",
      "prep_items",
      "preps",
      "ratings",
      "recipe_ingredients",
      "recipes",
      "rounds",
      "settings",
      "story_photos",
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

describe("export", () => {
  it("includes every kind of data but not the private calendar link", () => {
    const { db } = openDb(":memory:");
    calendarToken(db);
    const out = exportAll(db);
    expect(out.recipes.length).toBe(STARTER_RECIPES.length + STARTER_MOCKTAILS.length);
    expect(out.people.map((p) => p.name)).toEqual(["Paul", "Flendy"]);
    expect(out.swaps.length).toBeGreaterThan(20);
    expect(JSON.stringify(out.settings)).not.toContain("calendar_token");
    expect(JSON.stringify(out.people)).not.toContain("password");
  });
});
