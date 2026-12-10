import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { listPeople } from "@/server/people";
import { listRecipes, gallery, photoTime, setRecipePhoto } from "@/server/recipes";
import { averages, deleteTasting, logTasting, rateTasting, tastingLog } from "@/server/tastings";

let db: Db;
let paul: number, flendy: number, negroni: number;
beforeEach(() => {
  db = openDb(":memory:").db;
  [paul, flendy] = listPeople(db).map((p) => p.id) as [number, number];
  negroni = listRecipes(db).find((r) => r.name === "Negroni")!.id;
});

describe("the two of us", () => {
  it("seeds Paul and Flendy", () => {
    expect(listPeople(db).map((p) => p.name)).toEqual(["Paul", "Flendy"]);
  });
});

describe("tasting log", () => {
  it("logs who made it and who rated it, newest first", () => {
    const a = logTasting({ recipeId: negroni, madeBy: paul, ratedBy: paul, madeOn: "2026-12-08", stars: 4, note: "  A touch bitter " }, db);
    const b = logTasting({ recipeId: negroni, madeBy: flendy, ratedBy: paul, madeOn: "2026-12-09", stars: 5, note: null }, db);
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok) return;
    expect(rateTasting(a.id, flendy, 3, "Too strong for me", db)).toBe(true);
    const log = tastingLog(negroni, db);
    expect(log.map((t) => [t.madeOn, t.madeBy.name])).toEqual([
      ["2026-12-09", "Flendy"],
      ["2026-12-08", "Paul"],
    ]);
    expect(log[1]!.ratings.map((r) => [r.person.name, r.stars, r.note])).toEqual([
      ["Paul", 4, "A touch bitter"],
      ["Flendy", 3, "Too strong for me"],
    ]);
  });

  it("changes a rating instead of adding a second one", () => {
    const t = logTasting({ recipeId: negroni, madeBy: paul, ratedBy: paul, madeOn: "2026-12-09", stars: 2, note: null }, db);
    if (!t.ok) throw new Error();
    rateTasting(t.id, paul, 5, "Better than I thought", db);
    expect(tastingLog(negroni, db)[0]!.ratings).toHaveLength(1);
    expect(tastingLog(negroni, db)[0]!.ratings[0]!.stars).toBe(5);
  });

  it("averages each person's stars", () => {
    for (const s of [4, 5]) logTasting({ recipeId: negroni, madeBy: paul, ratedBy: paul, madeOn: "2026-12-09", stars: s, note: null }, db);
    logTasting({ recipeId: negroni, madeBy: paul, ratedBy: flendy, madeOn: "2026-12-09", stars: 3, note: null }, db);
    const avg = averages(db).get(negroni)!;
    expect(avg.map((a) => [a.person.name, a.stars, a.count])).toEqual([
      ["Paul", 4.5, 2],
      ["Flendy", 3, 1],
    ]);
  });

  it("refuses bad stars, dates and people", () => {
    expect(logTasting({ recipeId: negroni, madeBy: paul, ratedBy: paul, madeOn: "2026-12-09", stars: 6, note: null }, db).ok).toBe(false);
    expect(logTasting({ recipeId: negroni, madeBy: 99, ratedBy: paul, madeOn: "2026-12-09", stars: 4, note: null }, db).ok).toBe(false);
    expect(logTasting({ recipeId: negroni, madeBy: paul, ratedBy: paul, madeOn: "tonight", stars: 4, note: null }, db).ok).toBe(false);
    expect(rateTasting(12345, paul, 4, null, db)).toBe(false);
  });

  it("can log without stars and delete an entry", () => {
    const t = logTasting({ recipeId: negroni, madeBy: flendy, ratedBy: flendy, madeOn: "2026-12-09", stars: null, note: "Made for friends" }, db);
    if (!t.ok) throw new Error();
    expect(tastingLog(negroni, db)[0]!.notes).toBe("Made for friends");
    expect(deleteTasting(t.id, db)).toBe(true);
    expect(tastingLog(negroni, db)).toEqual([]);
  });
});

describe("drink photos", () => {
  it("keeps one photo per drink and lists the gallery newest first", () => {
    const [a, b] = listRecipes(db).map((r) => r.id) as [number, number];
    const old = `d${a}-${(1_700_000_000_000).toString(36)}ab12`;
    const fresh = `d${b}-${(1_800_000_000_000).toString(36)}cd34`;
    expect(photoTime(fresh)).toBe(1_800_000_000_000);
    setRecipePhoto(a, old, db);
    expect(setRecipePhoto(b, fresh, db)).toEqual({ found: true, old: null });
    expect(gallery(db).map((g) => g.photo)).toEqual([fresh, old]);
    expect(setRecipePhoto(a, null, db)).toEqual({ found: true, old });
  });
});
