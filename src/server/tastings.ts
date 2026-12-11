import { desc, eq, inArray } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { ratings, recipes, tastings, users } from "./db/schema";
import type { Person as FullPerson } from "./people";

/** Who made or rated a drink (the role doesn't matter here). */
type Person = Pick<FullPerson, "id" | "name" | "color">;

const db = (d?: Db) => d ?? getDb().db;

export type Rating = { person: Person; stars: number; note: string | null };
export type Tasting = { id: number; madeOn: string; madeBy: Person; notes: string | null; ratings: Rating[] };
export type Average = { person: Person; stars: number; count: number };

const validStars = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5;
const clean = (t: unknown, max = 500) => (typeof t === "string" && t.trim() ? t.trim().slice(0, max) : null);
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/**
 * Logs that someone made a drink, with the logger's own stars and note.
 * `madeBy` may be the other person ("Flendy made it, I'm rating it").
 */
export function logTasting(
  input: { recipeId: number; madeBy: number; ratedBy: number; madeOn: string; stars: number | null; note: string | null },
  d?: Db,
): { ok: true; id: number } | { ok: false; error: string } {
  const conn = db(d);
  if (!conn.select({ id: recipes.id }).from(recipes).where(eq(recipes.id, input.recipeId)).get()) return { ok: false, error: "That recipe is gone." };
  const people = new Set(conn.select({ id: users.id }).from(users).all().map((u) => u.id));
  if (!people.has(input.madeBy) || !people.has(input.ratedBy)) return { ok: false, error: "Pick who made it." };
  if (!isDate(input.madeOn)) return { ok: false, error: "Bad date." };
  if (input.stars != null && !validStars(input.stars)) return { ok: false, error: "Pick 1 to 5 stars." };
  const note = clean(input.note);
  const id = conn.transaction((tx) => {
    const tid = tx.insert(tastings).values({ recipeId: input.recipeId, madeBy: input.madeBy, madeOn: input.madeOn }).returning({ id: tastings.id }).get().id;
    if (input.stars != null) tx.insert(ratings).values({ tastingId: tid, userId: input.ratedBy, stars: input.stars, note }).run();
    else if (note) tx.update(tastings).set({ notes: note }).where(eq(tastings.id, tid)).run();
    return tid;
  });
  return { ok: true, id };
}

/** Adds or changes one person's stars and note on a tasting. */
export function rateTasting(tastingId: number, userId: number, stars: number, note: string | null, d?: Db): boolean {
  if (!validStars(stars)) return false;
  const conn = db(d);
  if (!conn.select({ id: tastings.id }).from(tastings).where(eq(tastings.id, tastingId)).get()) return false;
  if (!conn.select({ id: users.id }).from(users).where(eq(users.id, userId)).get()) return false;
  conn
    .insert(ratings)
    .values({ tastingId, userId, stars, note: clean(note) })
    .onConflictDoUpdate({ target: [ratings.tastingId, ratings.userId], set: { stars, note: clean(note) } })
    .run();
  return true;
}

export function deleteTasting(tastingId: number, d?: Db): boolean {
  return db(d).delete(tastings).where(eq(tastings.id, tastingId)).run().changes > 0;
}

/** A drink's tasting log, newest first, with everyone's ratings. */
export function tastingLog(recipeId: number, d?: Db): Tasting[] {
  const conn = db(d);
  const people = new Map(
    conn
      .select({ id: users.id, name: users.name, color: users.avatarColor })
      .from(users)
      .all()
      .map((p) => [p.id, p]),
  );
  const rows = conn
    .select()
    .from(tastings)
    .where(eq(tastings.recipeId, recipeId))
    .orderBy(desc(tastings.madeOn), desc(tastings.id))
    .all();
  if (!rows.length) return [];
  const rs = conn
    .select()
    .from(ratings)
    .where(inArray(ratings.tastingId, rows.map((r) => r.id)))
    .all();
  return rows.map((t) => ({
    id: t.id,
    madeOn: t.madeOn,
    madeBy: people.get(t.madeBy)!,
    notes: t.notes,
    ratings: rs
      .filter((r) => r.tastingId === t.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((r) => ({ person: people.get(r.userId)!, stars: r.stars, note: r.note })),
  }));
}

/** Each person's average stars for one drink (or every drink, keyed by recipe id). */
export function averages(d?: Db): Map<number, Average[]> {
  const conn = db(d);
  const rows = conn
    .select({ recipeId: tastings.recipeId, userId: ratings.userId, stars: ratings.stars })
    .from(ratings)
    .innerJoin(tastings, eq(tastings.id, ratings.tastingId))
    .all();
  const people = new Map(
    conn
      .select({ id: users.id, name: users.name, color: users.avatarColor })
      .from(users)
      .all()
      .map((p) => [p.id, p]),
  );
  const sums = new Map<string, { recipeId: number; userId: number; total: number; count: number }>();
  for (const r of rows) {
    const k = `${r.recipeId}:${r.userId}`;
    const s = sums.get(k) ?? { recipeId: r.recipeId, userId: r.userId, total: 0, count: 0 };
    s.total += r.stars;
    s.count += 1;
    sums.set(k, s);
  }
  const out = new Map<number, Average[]>();
  for (const s of sums.values()) {
    const list = out.get(s.recipeId) ?? [];
    list.push({ person: people.get(s.userId)!, stars: s.total / s.count, count: s.count });
    out.set(s.recipeId, list.sort((a, b) => a.person.id - b.person.id));
  }
  return out;
}

/** When each drink was last made and by whom (from the tasting log). */
export function lastMade(d?: Db): Map<number, { madeOn: string; by: string }> {
  const rows = db(d)
    .select({ recipeId: tastings.recipeId, madeOn: tastings.madeOn, by: users.name })
    .from(tastings)
    .innerJoin(users, eq(users.id, tastings.madeBy))
    .orderBy(desc(tastings.madeOn), desc(tastings.id))
    .all();
  const map = new Map<number, { madeOn: string; by: string }>();
  for (const r of rows) if (!map.has(r.recipeId)) map.set(r.recipeId, { madeOn: r.madeOn, by: r.by });
  return map;
}
