import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { recipes, rounds } from "./db/schema";
import { getRecipe } from "./recipes";
import { barDay } from "./requests";

const db = (d?: Db) => d ?? getDb().db;

/** House rules: three drinks a guest, a night at a time. Mocktails don't count. */
export const ROUND_LIMIT = 3;
/** Opening Make It for the same drink again within this long counts once (back and forth on the screen). */
const SAME_ROUND_MS = 30 * 60_000;

const isCocktail = (recipeId: number, d?: Db) => {
  const r = getRecipe(recipeId, d);
  return Boolean(r && !r.mocktail);
};

/** Tonight's drinks for one person, oldest first. */
export function roundsTonight(personId: number, d?: Db, now = new Date()): { recipeId: number; name: string }[] {
  return db(d)
    .select({ recipeId: rounds.recipeId, name: recipes.name })
    .from(rounds)
    .innerJoin(recipes, eq(recipes.id, rounds.recipeId))
    .where(and(eq(rounds.personId, personId), eq(rounds.barDay, barDay(now))))
    .orderBy(asc(rounds.id))
    .all();
}

export const atLimit = (personId: number, d?: Db, now = new Date()) => roundsTonight(personId, d, now).length >= ROUND_LIMIT;

/**
 * Counts a drink for someone. Mocktails are free. Returns false (and counts nothing) when they've had three tonight.
 * A repeat "make" of the same drink within half an hour is the same round.
 */
export function addRound(personId: number, recipeId: number, source: "make" | "request", d?: Db, now = new Date()): boolean {
  if (!isCocktail(recipeId, d)) return true;
  const conn = db(d);
  const day = barDay(now);
  const last = conn
    .select({ recipeId: rounds.recipeId, createdAt: rounds.createdAt })
    .from(rounds)
    .where(and(eq(rounds.personId, personId), eq(rounds.barDay, day)))
    .orderBy(desc(rounds.id))
    .get();
  if (source === "make" && last?.recipeId === recipeId && now.getTime() - Date.parse(last.createdAt) < SAME_ROUND_MS) return true;
  if (atLimit(personId, d, now)) return false;
  conn.insert(rounds).values({ personId, recipeId, barDay: day, source, createdAt: now.toISOString() }).run();
  return true;
}

/** Whether a cocktail may still be had tonight by this person (mocktails always may). */
export const mayHave = (personId: number, recipeId: number, d?: Db, now = new Date()) =>
  !isCocktail(recipeId, d) || !atLimit(personId, d, now);
