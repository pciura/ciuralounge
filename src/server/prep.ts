import crypto from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { ingredients, prepItems, preps, settings } from "./db/schema";

const db = (d?: Db) => d ?? getDb().db;

export const DEFAULT_BOTTLE_ML = 591; // 2½ US cups

export type PrepSummary = {
  slug: string;
  name: string;
  summary: string | null;
  keepsDays: number | null;
  madeOn: string | null;
};

export type PrepItem = {
  label: string;
  amount: number;
  measure: "g" | "ml" | "each";
  gramsPerCup: number | null;
  note: string | null;
};

export type Prep = PrepSummary & {
  id: number;
  yieldMl: number;
  method: string[];
  notes: string | null;
  source: string | null;
  sourceUrl: string | null;
  fillsBottle: boolean;
  makes: string | null;
  items: PrepItem[];
};

export function listPreps(d?: Db): PrepSummary[] {
  return db(d)
    .select({ slug: preps.slug, name: preps.name, summary: preps.summary, keepsDays: preps.keepsDays, madeOn: preps.madeOn })
    .from(preps)
    .orderBy(asc(preps.sortOrder), asc(preps.name))
    .all();
}

export function getPrep(slug: string, d?: Db): Prep | null {
  const row = db(d)
    .select({ p: preps, makes: ingredients.name })
    .from(preps)
    .leftJoin(ingredients, eq(preps.ingredientId, ingredients.id))
    .where(eq(preps.slug, slug))
    .get();
  if (!row) return null;
  const items = db(d)
    .select({
      label: prepItems.label,
      amount: prepItems.amount,
      measure: prepItems.measure,
      gramsPerCup: prepItems.gramsPerCup,
      note: prepItems.note,
    })
    .from(prepItems)
    .where(eq(prepItems.prepId, row.p.id))
    .orderBy(asc(prepItems.sortOrder))
    .all();
  const p = row.p;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    summary: p.summary,
    keepsDays: p.keepsDays,
    madeOn: p.madeOn,
    yieldMl: p.yieldMl,
    method: p.method.split("\n").filter(Boolean),
    notes: p.notes,
    source: p.source,
    sourceUrl: p.sourceUrl,
    fillsBottle: p.fillsBottle,
    makes: row.makes,
    items,
  };
}

/** How much our syrup bottles hold, in ml. */
export function getBottleMl(d?: Db): number {
  const v = db(d).select().from(settings).where(eq(settings.key, "bottle_ml")).get()?.value;
  const n = Number(v);
  return Number.isFinite(n) && n >= 30 && n <= 5000 ? n : DEFAULT_BOTTLE_ML;
}

export function setBottleMl(ml: number, d?: Db): void {
  if (!(Number.isFinite(ml) && ml >= 30 && ml <= 5000)) throw new Error("Bad bottle size");
  db(d)
    .insert(settings)
    .values({ key: "bottle_ml", value: String(Math.round(ml)) })
    .onConflictDoUpdate({ target: settings.key, set: { value: String(Math.round(ml)) } })
    .run();
}

/** We made a batch today: remember the date and put what it makes in stock. */
export function markMade(slug: string, isoDate: string, d?: Db): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) throw new Error("Bad date");
  const p = db(d).select({ id: preps.id, ingredientId: preps.ingredientId }).from(preps).where(eq(preps.slug, slug)).get();
  if (!p) return false;
  db(d).update(preps).set({ madeOn: isoDate }).where(eq(preps.id, p.id)).run();
  if (p.ingredientId) db(d).update(ingredients).set({ inStock: true, low: false }).where(eq(ingredients.id, p.ingredientId)).run();
  return true;
}

/** We used it all up (or poured it out): forget the batch and put the ingredient out of stock. */
export function clearMade(slug: string, d?: Db): boolean {
  const p = db(d).select({ id: preps.id, ingredientId: preps.ingredientId }).from(preps).where(eq(preps.slug, slug)).get();
  if (!p) return false;
  db(d).update(preps).set({ madeOn: null }).where(eq(preps.id, p.id)).run();
  if (p.ingredientId) db(d).update(ingredients).set({ inStock: false, low: false }).where(eq(ingredients.id, p.ingredientId)).run();
  return true;
}

/** Batches that are expired or expire within `withinDays` days, soonest first. */
export function dueBatches(today: string, withinDays = 2, d?: Db): (PrepSummary & { daysLeft: number })[] {
  return listPreps(d)
    .filter((p) => p.madeOn && p.keepsDays)
    .map((p) => {
      const useBy = new Date(Date.parse(`${p.madeOn}T00:00:00Z`) + p.keepsDays! * 86_400_000);
      const daysLeft = Math.round((useBy.getTime() - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
      return { ...p, daysLeft };
    })
    .filter((p) => p.daysLeft <= withinDays)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

/** The secret in our calendar link. Made on first use; anyone with the link can read batch dates. */
export function calendarToken(d?: Db): string {
  const row = db(d).select().from(settings).where(eq(settings.key, "calendar_token")).get();
  if (row) return row.value;
  const token = crypto.randomUUID().replace(/-/g, "");
  db(d).insert(settings).values({ key: "calendar_token", value: token }).onConflictDoNothing().run();
  return db(d).select().from(settings).where(eq(settings.key, "calendar_token")).get()!.value;
}

/** Batches with a use-by date, for the calendar. */
export function batchesWithDates(d?: Db): { slug: string; name: string; madeOn: string; keepsDays: number }[] {
  return listPreps(d)
    .filter((p): p is PrepSummary & { madeOn: string; keepsDays: number } => Boolean(p.madeOn && p.keepsDays))
    .map(({ slug, name, madeOn, keepsDays }) => ({ slug, name, madeOn, keepsDays }));
}
