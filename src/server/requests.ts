import { and, desc, eq, ne } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { drinkRequests, recipes, users } from "./db/schema";
import { addRound, mayHave } from "./rounds";

const db = (d?: Db) => d ?? getDb().db;
const TZ = () => process.env.TZ || "America/New_York";

/** A night at the bar runs until 5 AM, so a request at 1 AM still belongs to the evening before. */
export function barDay(now = new Date()): string {
  return new Date(now.getTime() - 5 * 3600_000).toLocaleDateString("en-CA", { timeZone: TZ() });
}

/** "6:40 PM" in our time zone. */
export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ() });
}

export type DrinkRequest = {
  id: number;
  recipeId: number;
  recipeName: string;
  by: { id: number; name: string; color: string };
  status: "open" | "made" | "declined";
  answeredBy: string | null;
  at: string;
};

function tonight(where: ReturnType<typeof and>, d?: Db): DrinkRequest[] {
  const asker = db(d)
    .select({
      id: drinkRequests.id,
      recipeId: drinkRequests.recipeId,
      recipeName: recipes.name,
      byId: users.id,
      byName: users.name,
      byColor: users.avatarColor,
      status: drinkRequests.status,
      answeredBy: drinkRequests.answeredBy,
      createdAt: drinkRequests.createdAt,
    })
    .from(drinkRequests)
    .innerJoin(recipes, eq(recipes.id, drinkRequests.recipeId))
    .innerJoin(users, eq(users.id, drinkRequests.requestedBy))
    .where(where)
    .orderBy(desc(drinkRequests.id))
    .all();
  const names = new Map(db(d).select({ id: users.id, name: users.name }).from(users).all().map((u) => [u.id, u.name]));
  return asker.map((r) => ({
    id: r.id,
    recipeId: r.recipeId,
    recipeName: r.recipeName,
    by: { id: r.byId, name: r.byName, color: r.byColor },
    status: r.status,
    answeredBy: r.answeredBy ? (names.get(r.answeredBy) ?? null) : null,
    at: clockTime(r.createdAt),
  }));
}

/** Asks for a drink tonight. One request at a time: a new one replaces your open one. Refused after three cocktails. */
export function requestDrink(recipeId: number, personId: number, d?: Db, now = new Date()): boolean {
  const conn = db(d);
  if (!conn.select({ id: recipes.id }).from(recipes).where(eq(recipes.id, recipeId)).get()) return false;
  if (!conn.select({ id: users.id }).from(users).where(eq(users.id, personId)).get()) return false;
  // House rules: after three cocktails tonight, no more cocktail requests.
  if (!mayHave(personId, recipeId, d, now)) return false;
  conn.transaction((tx) => {
    tx.delete(drinkRequests)
      .where(and(eq(drinkRequests.requestedBy, personId), eq(drinkRequests.barDay, barDay(now)), eq(drinkRequests.status, "open")))
      .run();
    tx.insert(drinkRequests).values({ recipeId, requestedBy: personId, barDay: barDay(now), createdAt: now.toISOString() }).run();
  });
  return true;
}

/** Takes back your open request tonight. */
export function withdrawRequest(personId: number, d?: Db, now = new Date()): boolean {
  return (
    db(d)
      .delete(drinkRequests)
      .where(and(eq(drinkRequests.requestedBy, personId), eq(drinkRequests.barDay, barDay(now)), eq(drinkRequests.status, "open")))
      .run().changes > 0
  );
}

/** The other person answers: making it, or not tonight. You can't answer your own request. */
export function answerRequest(id: number, personId: number, status: "made" | "declined", d?: Db, now = new Date()): number | null {
  const conn = db(d);
  const r = conn.select().from(drinkRequests).where(eq(drinkRequests.id, id)).get();
  if (!r || r.status !== "open" || r.requestedBy === personId) return null;
  // Making it counts as one of their three tonight; if they've had three since asking, it can't be made.
  if (status === "made" && !addRound(r.requestedBy, r.recipeId, "request", undefined, d, now)) return null;
  conn.update(drinkRequests).set({ status, answeredBy: personId, answeredAt: now.toISOString() }).where(eq(drinkRequests.id, id)).run();
  return r.recipeId;
}

/** One request, if it's still open tonight and someone else asked (so I can make it). */
export function openRequestFor(id: number, personId: number, d?: Db, now = new Date()) {
  const r = db(d).select().from(drinkRequests).where(eq(drinkRequests.id, id)).get();
  return r && r.status === "open" && r.requestedBy !== personId && r.barDay === barDay(now) ? r : null;
}

/** Open requests tonight from anyone but me: the banner on my Make Now. */
export function requestsForMe(personId: number, d?: Db, now = new Date()): DrinkRequest[] {
  return tonight(and(ne(drinkRequests.requestedBy, personId), eq(drinkRequests.barDay, barDay(now)), eq(drinkRequests.status, "open")), d);
}

/** My latest request tonight, open or answered, so I can see what happened to it. */
export function myRequest(personId: number, d?: Db, now = new Date()): DrinkRequest | null {
  return tonight(and(eq(drinkRequests.requestedBy, personId), eq(drinkRequests.barDay, barDay(now))), d)[0] ?? null;
}
