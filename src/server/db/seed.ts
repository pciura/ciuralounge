import { sql } from "drizzle-orm";
import type { Db } from "./index";
import { glasses, ingredients } from "./schema";
import { STARTER_GLASSES, STARTER_INGREDIENTS } from "./seed-data";

/**
 * Fills the starter bar list and glassware the very first time only (empty tables),
 * so anything Paul deletes later never comes back.
 */
export function seedIfEmpty(db: Db): void {
  const count = (t: typeof ingredients | typeof glasses) =>
    db.select({ n: sql<number>`count(*)` }).from(t).get()?.n ?? 0;
  db.transaction((tx) => {
    if (count(ingredients) === 0) tx.insert(ingredients).values(STARTER_INGREDIENTS).run();
    if (count(glasses) === 0) tx.insert(glasses).values(STARTER_GLASSES).run();
  });
}
