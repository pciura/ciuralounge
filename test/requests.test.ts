import { setRole } from "@/server/people";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { answerRequest, barDay, myRequest, requestDrink, requestsForMe, withdrawRequest } from "@/server/requests";
import { listRecipes } from "@/server/recipes";
import { lastMade, logTasting } from "@/server/tastings";
import { daysAgo } from "@/lib/when";

let db: Db;
const PAUL = 1;
const FLENDY = 2;
const at = (iso: string) => new Date(iso);
const evening = at("2026-12-10T23:40:00Z"); // 6:40 PM in New York
beforeEach(() => {
  process.env.TZ = "America/New_York";
  db = openDb(":memory:").db;
  setRole(1, "guest", db); // these tests are about the house rules for guests (Paul is the bartender by default)
});
const id = (name: string) => listRecipes(db).find((r) => r.name === name)!.id;

describe("drink requests", () => {
  it("shows Flendy's request to Paul, not to her, and keeps one at a time", () => {
    expect(requestDrink(id("Paloma"), FLENDY, db, evening)).toBe(true);
    expect(requestsForMe(PAUL, db, evening).map((r) => r.recipeName)).toEqual(["Paloma"]);
    expect(requestsForMe(FLENDY, db, evening)).toEqual([]);
    expect(requestsForMe(PAUL, db, evening)[0]!.at).toBe("6:40 PM");
    requestDrink(id("Margarita"), FLENDY, db, evening);
    expect(requestsForMe(PAUL, db, evening).map((r) => r.recipeName)).toEqual(["Margarita"]);
  });

  it("Paul answers; Flendy sees the answer; she can't answer her own", () => {
    requestDrink(id("Paloma"), FLENDY, db, evening);
    const r = requestsForMe(PAUL, db, evening)[0]!;
    expect(answerRequest(r.id, FLENDY, "made", db, evening)).toBeNull();
    expect(answerRequest(r.id, PAUL, "made", db, evening)).toBe(id("Paloma"));
    expect(requestsForMe(PAUL, db, evening)).toEqual([]);
    expect(myRequest(FLENDY, db, evening)).toMatchObject({ status: "made", answeredBy: "Paul" });
    expect(answerRequest(r.id, PAUL, "declined", db, evening)).toBeNull();
  });

  it("can be taken back, and clears when the night ends at 5 AM", () => {
    requestDrink(id("Paloma"), FLENDY, db, evening);
    expect(requestsForMe(PAUL, db, at("2026-12-11T09:30:00Z"))).toHaveLength(1); // 4:30 AM, still the same night
    expect(requestsForMe(PAUL, db, at("2026-12-11T10:30:00Z"))).toHaveLength(0); // 5:30 AM, next day
    expect(withdrawRequest(FLENDY, db, evening)).toBe(true);
    expect(requestsForMe(PAUL, db, evening)).toHaveLength(0);
    expect(myRequest(FLENDY, db, evening)).toBeNull();
    expect(barDay(at("2026-12-11T04:00:00Z"))).toBe("2026-12-10");
  });
});

describe("last made", () => {
  it("uses the newest tasting and says it in plain words", () => {
    logTasting({ recipeId: id("Negroni"), madeBy: PAUL, ratedBy: PAUL, madeOn: "2026-12-01", stars: null, note: null }, db);
    logTasting({ recipeId: id("Negroni"), madeBy: FLENDY, ratedBy: FLENDY, madeOn: "2026-12-06", stars: 5, note: null }, db);
    expect(lastMade(db).get(id("Negroni"))).toEqual({ madeOn: "2026-12-06", by: "Flendy" });
    expect(lastMade(db).has(id("Paloma"))).toBe(false);
    expect(daysAgo("2026-12-10", "2026-12-10")).toBe("today");
    expect(daysAgo("2026-12-09", "2026-12-10")).toBe("yesterday");
    expect(daysAgo("2026-12-06", "2026-12-10")).toBe("4 days ago");
    expect(daysAgo("2026-11-30", "2026-12-10")).toBe("Nov 30");
    expect(daysAgo("2025-12-30", "2026-01-10")).toBe("Dec 30, 2025");
  });
});
