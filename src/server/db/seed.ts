import { sql } from "drizzle-orm";
import type { Db } from "./index";
import { glasses, ingredients, prepItems, preps } from "./schema";
import { STARTER_PREPS } from "./prep-data";
import { STARTER_GLASSES, STARTER_INGREDIENTS } from "./seed-data";

/**
 * Fills each starter list the very first time only (when its table is empty),
 * so anything deleted later never comes back.
 */
export function seedIfEmpty(db: Db): void {
  const count = (t: typeof ingredients | typeof glasses | typeof preps) =>
    db.select({ n: sql<number>`count(*)` }).from(t).get()?.n ?? 0;
  db.transaction((tx) => {
    if (count(ingredients) === 0) tx.insert(ingredients).values(STARTER_INGREDIENTS).run();
    if (count(glasses) === 0) tx.insert(glasses).values(STARTER_GLASSES).run();
    if (count(preps) === 0) seedPreps(tx as unknown as Db);
  });
}

function seedPreps(db: Db): void {
  const existing = new Map(
    db
      .select({ id: ingredients.id, name: ingredients.name })
      .from(ingredients)
      .all()
      .map((r) => [r.name.toLowerCase(), r.id]),
  );
  STARTER_PREPS.forEach((p, i) => {
    let ingredientId = existing.get(p.makes.name.toLowerCase());
    if (ingredientId === undefined) {
      ingredientId = db
        .insert(ingredients)
        .values({ name: p.makes.name, category: p.makes.category, abv: 0 })
        .returning({ id: ingredients.id })
        .get().id;
      existing.set(p.makes.name.toLowerCase(), ingredientId);
    }
    const prepId = db
      .insert(preps)
      .values({
        slug: p.slug,
        name: p.name,
        summary: p.summary,
        ingredientId,
        yieldMl: p.yieldMl,
        method: p.method.join("\n"),
        keepsDays: p.keepsDays,
        notes: p.notes ?? null,
        source: p.source ?? null,
        sourceUrl: p.sourceUrl ?? null,
        fillsBottle: p.fillsBottle ?? true,
        sortOrder: i,
      })
      .returning({ id: preps.id })
      .get().id;
    db.insert(prepItems)
      .values(
        p.items.map((it, j) => ({
          prepId,
          label: it.label,
          amount: it.amount,
          measure: it.measure,
          gramsPerCup: it.gramsPerCup ?? null,
          note: it.note ?? null,
          sortOrder: j,
        })),
      )
      .run();
  });
}
