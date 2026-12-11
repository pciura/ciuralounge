import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb, type Db } from "./db";
import { users } from "./db/schema";

export type Role = "bartender" | "guest";
export type Person = { id: number; name: string; color: string; role: Role };

/** The cookie that remembers who is using this phone (no password: the app is only on our tailnet). */
export const WHO_COOKIE = "lounge_who";
/** Set when a bartender taps "See as guest": this phone shows the guest view until switched back. */
export const VIEW_COOKIE = "lounge_view";

const db = (d?: Db) => d ?? getDb().db;
const cols = { id: users.id, name: users.name, color: users.avatarColor, role: users.role };

export function listPeople(d?: Db): Person[] {
  return db(d).select(cols).from(users).orderBy(asc(users.id)).all();
}

export function getPerson(id: number, d?: Db): Person | null {
  return db(d).select(cols).from(users).where(eq(users.id, id)).get() ?? null;
}

export const isBartender = (id: number, d?: Db) => getPerson(id, d)?.role === "bartender";

export function setRole(id: number, role: Role, d?: Db): boolean {
  if (role !== "bartender" && role !== "guest") return false;
  return db(d).update(users).set({ role }).where(eq(users.id, id)).run().changes > 0;
}

/** Who's using this phone, or null if they haven't picked yet. */
export async function currentPerson(): Promise<Person | null> {
  const id = Number((await cookies()).get(WHO_COOKIE)?.value);
  return Number.isInteger(id) && id > 0 ? getPerson(id) : null;
}

/** Whether this phone sees the guest view on purpose ("See as guest"). */
export async function seeingAsGuest(): Promise<boolean> {
  return (await cookies()).get(VIEW_COOKIE)?.value === "guest";
}

/** What this phone shows: the bartender view only for a bartender who isn't previewing the guest view. */
export async function bartenderView(me?: Person | null): Promise<boolean> {
  const p = me === undefined ? await currentPerson() : me;
  return p?.role === "bartender" && !(await seeingAsGuest());
}
