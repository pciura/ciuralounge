import { setRole } from "@/server/people";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { listRecipes } from "@/server/recipes";
import { answerRequest, openRequestFor, requestDrink, requestsForMe } from "@/server/requests";
import { addRound as add, atLimit, defaultDrinker, drinksTonight, mayHave, roundsTonight, setDrinker, tonightsTab } from "@/server/rounds";

let db: Db;
const PAUL = 1;
const FLENDY = 2;
const at = (iso: string) => new Date(iso);
const t = (min: number) => new Date(Date.parse("2026-12-11T02:00:00Z") + min * 60_000); // 9 PM New York, plus minutes
beforeEach(() => {
  process.env.TZ = "America/New_York";
  db = openDb(":memory:").db;
  setRole(1, "guest", db); // these tests are about the house rules for guests (Paul is the bartender by default)
});
const id = (name: string) => listRecipes(db).find((r) => r.name === name)!.id;
/** Pours for yourself; true if it counted (or was free). */
const addRound = (who: number, recipeId: number, source: "make" | "request", d: Db, now: Date) => add(who, recipeId, source, undefined, d, now) !== null;

describe("three drinks a guest", () => {
  it("counts cocktails, not mocktails, and stops at three", () => {
    expect(addRound(PAUL, id("Negroni"), "make", db, t(0))).toBe(true);
    expect(addRound(PAUL, id("Shirley Temple"), "make", db, t(5))).toBe(true);
    expect(addRound(PAUL, id("Paloma"), "make", db, t(40))).toBe(true);
    expect(addRound(PAUL, id("Margarita"), "make", db, t(80))).toBe(true);
    expect(roundsTonight(PAUL, db, t(81)).map((r) => r.name)).toEqual(["Negroni", "Paloma", "Margarita"]);
    expect(atLimit(PAUL, db, t(81))).toBe(true);
    expect(addRound(PAUL, id("Manhattan"), "make", db, t(90))).toBe(false);
    expect(mayHave(PAUL, id("Shirley Temple"), db, t(90))).toBe(true);
    expect(atLimit(FLENDY, db, t(90))).toBe(false);
  });

  it("a double tap on Mark as Made is one drink, but a second Negroni later is two", () => {
    addRound(PAUL, id("Negroni"), "make", db, t(0));
    addRound(PAUL, id("Negroni"), "make", db, t(1));
    expect(roundsTonight(PAUL, db, t(2))).toHaveLength(1);
    addRound(PAUL, id("Negroni"), "make", db, t(10));
    expect(roundsTonight(PAUL, db, t(11))).toHaveLength(2);
  });

  it("resets at 5 AM", () => {
    for (const [i, n] of ["Negroni", "Paloma", "Margarita"].entries()) addRound(PAUL, id(n), "make", db, t(i * 40));
    expect(atLimit(PAUL, db, at("2026-12-11T09:30:00Z"))).toBe(true); // 4:30 AM
    expect(atLimit(PAUL, db, at("2026-12-11T10:30:00Z"))).toBe(false); // 5:30 AM
  });

  it("a made request counts for the one who asked, and stops after three", () => {
    for (const [i, n] of ["Negroni", "Paloma"].entries()) addRound(FLENDY, id(n), "make", db, t(i * 40));
    expect(requestDrink(id("Margarita"), FLENDY, db, t(90))).toBe(true);
    const r = requestsForMe(PAUL, db, t(91))[0]!;
    expect(answerRequest(r.id, PAUL, "made", db, t(92))).toBe(id("Margarita"));
    expect(roundsTonight(FLENDY, db, t(93))).toHaveLength(3);
    expect(roundsTonight(PAUL, db, t(93))).toHaveLength(0);
    expect(requestDrink(id("Manhattan"), FLENDY, db, t(100))).toBe(false);
    expect(requestDrink(id("Shirley Temple"), FLENDY, db, t(100))).toBe(true);
  });

  it("an open request can't be made once they've had three since asking", () => {
    addRound(FLENDY, id("Negroni"), "make", db, t(0));
    requestDrink(id("Margarita"), FLENDY, db, t(5));
    addRound(FLENDY, id("Paloma"), "make", db, t(40));
    addRound(FLENDY, id("Manhattan"), "make", db, t(80));
    const r = requestsForMe(PAUL, db, t(90))[0]!;
    expect(answerRequest(r.id, PAUL, "made", db, t(91))).toBeNull();
    expect(answerRequest(r.id, PAUL, "declined", db, t(92))).toBe(id("Margarita"));
  });

  it("counts guests and lets the bartender switch who a drink is for", () => {
    const first = add(PAUL, id("Negroni"), "make", defaultDrinker(PAUL, db, t(0)), db, t(0))!;
    expect(first.drinker).toBe("u2"); // first drink of the night on Paul's phone starts on Flendy
    expect(setDrinker(first.id!, "g1", PAUL, db, t(1))).toBe(true);
    expect(drinksTonight("g1", db, t(2)).map((r) => r.name)).toEqual(["Negroni"]);
    expect(roundsTonight(FLENDY, db, t(2))).toHaveLength(0);
    expect(defaultDrinker(PAUL, db, t(3))).toBe("g1"); // the next one starts on whoever got the last one
    expect(setDrinker(first.id!, "g2", FLENDY, db, t(4))).toBe(false); // not Flendy's pour to move
    for (const [i, n] of ["Paloma", "Margarita"].entries()) add(PAUL, id(n), "make", "g1", db, t(40 + i * 40));
    expect(add(PAUL, id("Manhattan"), "make", "g1", db, t(130))).toBeNull();
    const other = add(PAUL, id("Manhattan"), "make", "g2", db, t(131))!;
    expect(setDrinker(other.id!, "g1", PAUL, db, t(132))).toBe(false); // Guest 1 has had three
    const tab = tonightsTab(db, t(133));
    expect(tab.map((p) => p.key)).toEqual(["u1", "u2", "g1", "g2", "g3", "g4", "g5"]);
    expect(tab.find((p) => p.key === "g1")).toMatchObject({ name: "Guest 1", count: 3, full: true });
  });

  it("a request stays open (and uncounted) until it's served", () => {
    requestDrink(id("Paloma"), FLENDY, db, t(0));
    const r = requestsForMe(PAUL, db, t(1))[0]!;
    expect(openRequestFor(r.id, PAUL, db, t(30))).toMatchObject({ id: r.id, requestedBy: FLENDY });
    expect(openRequestFor(r.id, FLENDY, db, t(30))).toBeNull(); // not hers to make
    expect(roundsTonight(FLENDY, db, t(30))).toHaveLength(0);
    answerRequest(r.id, PAUL, "made", db, t(31));
    expect(openRequestFor(r.id, PAUL, db, t(32))).toBeNull();
    expect(roundsTonight(FLENDY, db, t(32))).toHaveLength(1);
  });
});
