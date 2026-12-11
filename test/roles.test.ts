import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { getPerson, isBartender, listPeople, setRole } from "@/server/people";
import { listRecipes } from "@/server/recipes";
import { requestDrink } from "@/server/requests";
import { addRound, atLimit, mayHave, setDrinker, tonightsTab, userKey } from "@/server/rounds";

let db: Db;
const PAUL = 1;
const FLENDY = 2;
const t = (min: number) => new Date(Date.parse("2026-12-11T02:00:00Z") + min * 60_000); // 9 PM New York, plus minutes
beforeEach(() => {
  process.env.TZ = "America/New_York";
  db = openDb(":memory:").db;
});
const id = (name: string) => listRecipes(db).find((r) => r.name === name)!.id;

describe("bartender and guests", () => {
  it("Paul is the bartender and Flendy a guest on a new bar", () => {
    expect(listPeople(db).map((p) => [p.name, p.role])).toEqual([
      ["Paul", "bartender"],
      ["Flendy", "guest"],
    ]);
    expect(isBartender(PAUL, db)).toBe(true);
    expect(isBartender(FLENDY, db)).toBe(false);
  });

  it("the role can be changed in settings, and only to bartender or guest", () => {
    expect(setRole(FLENDY, "bartender", db)).toBe(true);
    expect(getPerson(FLENDY, db)?.role).toBe("bartender");
    expect(setRole(FLENDY, "owner" as never, db)).toBe(false);
    expect(setRole(99, "guest", db)).toBe(false);
  });

  it("the bartender has no three-drink limit", () => {
    for (const [i, name] of ["Negroni", "Paloma", "Margarita", "Manhattan"].entries())
      expect(addRound(PAUL, id(name), "make", userKey(PAUL), db, t(i * 40))).not.toBeNull();
    expect(atLimit(PAUL, db, t(200))).toBe(false);
    expect(mayHave(PAUL, id("Daiquiri"), db, t(200))).toBe(true);
    expect(requestDrink(id("Daiquiri"), PAUL, db, t(200))).toBe(true);
    const me = tonightsTab(db, t(200)).find((p) => p.key === userKey(PAUL))!;
    expect(me).toMatchObject({ count: 4, full: false, bartender: true });
  });

  it("guests still stop at three, and a round can move to the bartender after", () => {
    for (const [i, name] of ["Negroni", "Paloma", "Margarita"].entries()) addRound(PAUL, id(name), "make", userKey(FLENDY), db, t(i * 40));
    expect(atLimit(FLENDY, db, t(200))).toBe(true);
    expect(addRound(PAUL, id("Manhattan"), "make", userKey(FLENDY), db, t(200))).toBeNull();
    const r = addRound(PAUL, id("Manhattan"), "make", "g1", db, t(210))!;
    expect(setDrinker(r.id!, userKey(PAUL), PAUL, db, t(211))).toBe(true);
    expect(setDrinker(r.id!, userKey(FLENDY), PAUL, db, t(212))).toBe(false);
  });

  it("a guest made bartender loses the limit too", () => {
    for (const [i, name] of ["Negroni", "Paloma", "Margarita"].entries()) addRound(FLENDY, id(name), "make", userKey(FLENDY), db, t(i * 40));
    expect(atLimit(FLENDY, db, t(200))).toBe(true);
    setRole(FLENDY, "bartender", db);
    expect(atLimit(FLENDY, db, t(200))).toBe(false);
  });
});
