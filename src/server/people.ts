import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb, type Db } from "./db";
import { users } from "./db/schema";

export type Person = { id: number; name: string; color: string };

/** The cookie that remembers who is using this phone (no password: the app is only on our tailnet). */
export const WHO_COOKIE = "lounge_who";

const db = (d?: Db) => d ?? getDb().db;

export function listPeople(d?: Db): Person[] {
  return db(d)
    .select({ id: users.id, name: users.name, color: users.avatarColor })
    .from(users)
    .orderBy(asc(users.id))
    .all();
}

export function getPerson(id: number, d?: Db): Person | null {
  return (
    db(d)
      .select({ id: users.id, name: users.name, color: users.avatarColor })
      .from(users)
      .where(eq(users.id, id))
      .get() ?? null
  );
}

/** Who's using this phone, or null if they haven't picked yet. */
export async function currentPerson(): Promise<Person | null> {
  const id = Number((await cookies()).get(WHO_COOKIE)?.value);
  return Number.isInteger(id) && id > 0 ? getPerson(id) : null;
}
