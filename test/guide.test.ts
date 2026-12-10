import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { bottles, ingredients } from "@/server/db/schema";
import { bestTier, getGuide, parsePicks, saveGuide, sameBrand, whereItMatters, type Pick } from "@/server/guide";

let db: Db;
beforeEach(() => {
  delete process.env.ANTHROPIC_API_KEY;
  db = openDb(":memory:").db;
});
const ing = (name: string) => db.select().from(ingredients).all().find((i) => i.name === name)!.id;
const PICKS: Pick[] = [
  { tier: "top", brand: "Belvedere", price: 35, rating: 4.5, reason: "Silky and clean.", labelColor: "#C9D4E0" },
  { tier: "mid", brand: "Tito's Handmade", price: 22, rating: 4, reason: "Smooth, great value.", labelColor: "#E3B866" },
  { tier: "budget", brand: "Smirnoff No. 21", price: 15, rating: 3.5, reason: "Fine under citrus.", labelColor: "#C9544F" },
];

describe("buying guide", () => {
  it("accepts exactly one pick per shelf and cleans odd values", () => {
    expect(parsePicks({ picks: PICKS })).toHaveLength(3);
    expect(parsePicks({ picks: PICKS.slice(0, 2) })).toBeNull();
    expect(parsePicks({ picks: [{ ...PICKS[0], price: -3 }, PICKS[1], PICKS[2]] })).toBeNull();
    const odd = parsePicks({ picks: [{ ...PICKS[0], rating: 4.3, labelColor: "red" }, PICKS[1], PICKS[2]] })!;
    expect(odd[0]).toMatchObject({ rating: 4.5, labelColor: "#D1AE68" });
  });

  it("works out where the bottle matters from our own recipes", () => {
    const vodka = whereItMatters(ing("Vodka"), db);
    expect(vodka.find((m) => m.drink === "Lemon Drop")).toMatchObject({ note: "Citrus covers it", verdict: "Mid is plenty" });
    expect(vodka.find((m) => m.drink === "Moscow Mule")).toMatchObject({ note: "Ginger Beer leads", verdict: "Budget is fine" });
    expect(whereItMatters(ing("Gin"), db).find((m) => m.drink === "Negroni")).toMatchObject({ note: "Shows off the Gin", verdict: "Top or Mid", score: 2 });
  });

  it("picks the shelf that fits the drinks we make", () => {
    const m = (score: 0 | 1 | 2) => ({ recipeId: 1, drink: "x", note: "", verdict: "", score });
    expect(bestTier([])).toBe("mid");
    expect(bestTier([m(0), m(0)])).toBe("budget");
    expect(bestTier([m(0), m(1)])).toBe("mid");
    expect(bestTier([m(2), m(2), m(1)])).toBe("top");
    expect(bestTier([m(2), m(1), m(0)])).toBe("mid");
  });

  it("matches our bottle's brand to a pick", () => {
    expect(sameBrand("Tito's Handmade", "Tito's Handmade Vodka")).toBe(true);
    expect(sameBrand("Grand Marnier", "Grand Marnier Cordon Rouge")).toBe(true);
    expect(sameBrand("Belvedere", "Tito's")).toBe(false);
  });

  it("serves a saved guide without the key, with our own bottle photo first", async () => {
    const vodka = ing("Vodka");
    expect(await getGuide(vodka, {}, db)).toMatchObject({ error: expect.stringContaining("key") });
    db.insert(bottles).values({ ingredientId: vodka, brand: "Tito's Handmade", photo: "abc123" }).run();
    saveGuide(vodka, PICKS, "2026-12-10T12:00:00.000Z", db);
    const g = await getGuide(vodka, {}, db);
    if ("error" in g) throw new Error(g.error);
    expect(g.asOf).toBe("2026-12-10");
    expect(g.picks.map((p) => p.photo)).toEqual([null, "abc123", null]);
    expect(g.best).toBe("mid");
    expect(await getGuide(ing("Lime Juice"), {}, db)).toMatchObject({ error: "No buying guide for this one." });
  });
});
