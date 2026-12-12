import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { recipes, rounds } from "./db/schema";
import { isBartender, listPeople } from "./people";
import { getRecipe } from "./recipes";
import { barDay } from "./requests";

const db = (d?: Db) => d ?? getDb().db;

/** House rules: three drinks a guest, a night at a time. Mocktails don't count. */
export const ROUND_LIMIT = 3;
/** Mark as Made for the same drink and the same person again within this long is one drink (a double tap). */
const SAME_ROUND_MS = 2 * 60_000;
export const GUESTS = 5;
const GUEST_COLORS = ["#8FC7A8", "#9DB4E0", "#C9A0DC", "#E0B48F", "#A8C78F"];

/** Who drinks a round: "u<user id>" for one of us, "g1".."g5" for a guest. */
export type DrinkerKey = string;
export const userKey = (id: number): DrinkerKey => `u${id}`;
export const isDrinkerKey = (k: unknown): k is DrinkerKey => typeof k === "string" && /^(u\d{1,6}|g[1-5])$/.test(k);

export type Drinker = {
  key: DrinkerKey;
  name: string;
  letter: string;
  color: string;
  drinks: string[];
  count: number;
  full: boolean;
  /** The bartender has no three-drink limit (and isn't on the tab unless they had one). */
  bartender: boolean;
};

/** The bartender is never cut off. */
const unlimited = (key: DrinkerKey, d?: Db) => /^u\d+$/.test(key) && isBartender(Number(key.slice(1)), d);

/** Older rows (before guests) have no drinker: whoever's phone it was drank it. */
const who = sql<string>`coalesce(${rounds.drinker}, 'u' || ${rounds.personId})`;

const isCocktail = (recipeId: number, d?: Db) => {
  const r = getRecipe(recipeId, d);
  return Boolean(r && !r.mocktail);
};

/** Tonight's drinks for one drinker, oldest first. */
export function drinksTonight(key: DrinkerKey, d?: Db, now = new Date()): { recipeId: number; name: string }[] {
  return db(d)
    .select({ recipeId: rounds.recipeId, name: recipes.name })
    .from(rounds)
    .innerJoin(recipes, eq(recipes.id, rounds.recipeId))
    .where(and(eq(who, key), eq(rounds.barDay, barDay(now))))
    .orderBy(asc(rounds.id))
    .all();
}

/** One of us, by user id. */
export const roundsTonight = (personId: number, d?: Db, now = new Date()) => drinksTonight(userKey(personId), d, now);
export const atLimit = (personId: number, d?: Db, now = new Date()) => keyAtLimit(userKey(personId), d, now);
const keyAtLimit = (key: DrinkerKey, d?: Db, now = new Date()) => !unlimited(key, d) && drinksTonight(key, d, now).length >= ROUND_LIMIT;

/** Everyone who can drink tonight: the two of us, then Guest 1 to 5, each with tonight's drinks. */
export function tonightsTab(d?: Db, now = new Date()): Drinker[] {
  const people = listPeople(d).map((p) => ({
    key: userKey(p.id),
    name: p.name,
    letter: p.name.slice(0, 1),
    color: p.color,
    bartender: p.role === "bartender",
  }));
  const guests = GUEST_COLORS.map((color, i) => ({ key: `g${i + 1}`, name: `Guest ${i + 1}`, letter: String(i + 1), color, bartender: false }));
  return [...people, ...guests].map((p) => {
    const drinks = drinksTonight(p.key, d, now).map((r) => r.name);
    return { ...p, drinks, count: drinks.length, full: !p.bartender && drinks.length >= ROUND_LIMIT };
  });
}

/**
 * Counts a drink. Mocktails are free. Returns the round's id, or null when the drinker has had three tonight.
 * `maker` is whose phone poured it. Counted when Mark as Made is tapped (2026-12-12, Paul), not when Make It opens,
 * so looking at or testing a recipe never counts. The same drink for the same person within two minutes is one drink.
 */
export function addRound(
  maker: number,
  recipeId: number,
  source: "make" | "request",
  drinker: DrinkerKey = userKey(maker),
  d?: Db,
  now = new Date(),
): { id: number | null; drinker: DrinkerKey } | null {
  if (!isCocktail(recipeId, d)) return { id: null, drinker };
  const conn = db(d);
  const day = barDay(now);
  if (source === "make") {
    const last = lastPour(maker, d, now);
    if (last && last.recipeId === recipeId && last.drinker === drinker && now.getTime() - Date.parse(last.createdAt) < SAME_ROUND_MS)
      return { id: last.id, drinker: last.drinker };
  }
  if (keyAtLimit(drinker, d, now)) return null;
  const row = conn.insert(rounds).values({ personId: maker, recipeId, barDay: day, source, drinker, createdAt: now.toISOString() }).returning({ id: rounds.id }).get();
  return { id: row.id, drinker };
}

/** The last drink this phone poured on Make It tonight. */
function lastPour(maker: number, d?: Db, now = new Date()) {
  return (
    db(d)
      .select({ id: rounds.id, recipeId: rounds.recipeId, createdAt: rounds.createdAt, drinker: who })
      .from(rounds)
      .where(and(eq(rounds.personId, maker), eq(rounds.barDay, barDay(now)), eq(rounds.source, "make")))
      .orderBy(desc(rounds.id))
      .get() ?? null
  );
}

/** Who Make It starts on: whoever this phone last poured for tonight; first drink of the night, the other one of us. */
export function defaultDrinker(maker: number, d?: Db, now = new Date()): DrinkerKey {
  const last = lastPour(maker, d, now);
  if (last) return last.drinker;
  const other = listPeople(d).find((p) => p.id !== maker);
  return userKey(other?.id ?? maker);
}

/** Moves a round poured on this phone tonight to someone else. False if they've had three, or it isn't ours to move. */
export function setDrinker(roundId: number, drinker: DrinkerKey, maker: number, d?: Db, now = new Date()): boolean {
  const conn = db(d);
  const r = conn.select({ drinker: who, personId: rounds.personId, barDay: rounds.barDay, source: rounds.source }).from(rounds).where(eq(rounds.id, roundId)).get();
  if (!r || r.personId !== maker || r.barDay !== barDay(now) || r.source !== "make") return false;
  if (r.drinker === drinker) return true;
  if (keyAtLimit(drinker, d, now)) return false;
  conn.update(rounds).set({ drinker }).where(eq(rounds.id, roundId)).run();
  return true;
}

/** Whether one of us may still have this drink tonight (mocktails always may). */
/** Whether this drinker can have another cocktail tonight. */
export const canHaveAnother = (key: DrinkerKey, d?: Db, now = new Date()) => !keyAtLimit(key, d, now);

export const mayHave = (personId: number, recipeId: number, d?: Db, now = new Date()) =>
  !isCocktail(recipeId, d) || !atLimit(personId, d, now);
