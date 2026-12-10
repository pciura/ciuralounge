import { and, asc, eq, isNotNull } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { bottles, buyingGuides, ingredients, recipeIngredients, recipes } from "./db/schema";
import { askJson, labelReadingEnabled } from "./label";
import { lineVolumeMl, type Unit } from "@/lib/drink";

const db = (d?: Db) => d ?? getDb().db;

/** Only bottles where the brand makes a difference get a buying guide. */
export const GUIDE_CATEGORIES = new Set<string>(["spirit", "liqueur", "wine", "bitters"]);
/** A guide older than this is asked again the next time it's opened. */
const STALE_DAYS = 120;

export type Tier = "top" | "mid" | "budget";
export const TIER_LABEL: Record<Tier, string> = { top: "Top Shelf", mid: "Mid Shelf", budget: "Budget" };

export type Pick = {
  tier: Tier;
  brand: string;
  /** Typical US price for a 750 ml bottle, in dollars. */
  price: number;
  /** 1 to 5, in halves. */
  rating: number;
  reason: string;
  /** For the drawn bottle when we have no photo: the label's main colour. */
  labelColor: string;
};

export type Matter = { recipeId: number; drink: string; note: string; verdict: string; score: 0 | 1 | 2 };

export type Guide = {
  ingredient: { id: number; name: string };
  picks: (Pick & { photo: string | null })[];
  /** When the picks were asked (YYYY-MM-DD). */
  asOf: string;
  best: Tier;
  matters: Matter[];
};

const TIERS: Tier[] = ["top", "mid", "budget"];
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

/** Checks Claude's answer so nothing odd reaches the screen: exactly one pick per shelf. */
export function parsePicks(raw: unknown): Pick[] | null {
  const list = (raw as { picks?: unknown })?.picks;
  if (!Array.isArray(list)) return null;
  const out: Pick[] = [];
  for (const tier of TIERS) {
    const p = list.find((x) => (x as { tier?: unknown })?.tier === tier) as Record<string, unknown> | undefined;
    if (!p) return null;
    const brand = str(p.brand, 50);
    const price = Math.round(Number(p.price));
    const rating = Math.round(Number(p.rating) * 2) / 2;
    if (!brand || !(price > 0 && price < 2000) || !(rating >= 1 && rating <= 5)) return null;
    const color = str(p.labelColor, 7);
    out.push({ tier, brand, price, rating, reason: str(p.reason, 90), labelColor: /^#[0-9a-f]{6}$/i.test(color) ? color : "#D1AE68" });
  }
  return out;
}

async function askPicks(name: string, category: string): Promise<Pick[]> {
  const prompt = [
    `Help a home bartender who doesn't know spirits buy a bottle of ${name} (${category}) at a US liquor store for mixing cocktails.`,
    "Give exactly three picks that are widely available in US liquor stores: one top shelf, one mid shelf, one budget.",
    "brand: the name as people say it in the store, short (under 22 characters), without the spirit type, e.g. \"Tito's Handmade\".",
    "price: the typical US shelf price in dollars for a 750 ml bottle, rounded to the dollar.",
    "rating: your honest quality rating for cocktails, 1 to 5 in steps of 0.5.",
    'reason: one short line (under 70 characters) on why it earns that rating, e.g. "Silky and clean. Worth it where vodka is the star."',
    "labelColor: the label's main colour as a hex code, so we can draw the bottle.",
  ].join("\n");
  const raw = await askJson(prompt, {
    type: "object",
    additionalProperties: false,
    required: ["picks"],
    properties: {
      picks: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["tier", "brand", "price", "rating", "reason", "labelColor"],
          properties: {
            tier: { type: "string", enum: TIERS },
            brand: { type: "string" },
            price: { type: "number" },
            rating: { type: "number" },
            reason: { type: "string" },
            labelColor: { type: "string" },
          },
        },
      },
    },
  });
  const picks = parsePicks(raw);
  if (!picks) throw new Error("The guide came back incomplete. Try again.");
  return picks;
}

/** How much each of our drinks shows off this bottle, worked out from our own recipes (nothing is sent anywhere). */
export function whereItMatters(ingredientId: number, d?: Db): Matter[] {
  const conn = db(d);
  const rows = conn
    .select({
      recipeId: recipes.id,
      drink: recipes.name,
      method: recipes.method,
      ingredientId: ingredients.id,
      name: ingredients.name,
      category: ingredients.category,
      amount: recipeIngredients.amount,
      unit: recipeIngredients.unit,
      optional: recipeIngredients.optional,
    })
    .from(recipeIngredients)
    .innerJoin(recipes, eq(recipes.id, recipeIngredients.recipeId))
    .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .orderBy(asc(recipes.name), asc(recipeIngredients.sortOrder))
    .all();
  const byRecipe = new Map<number, typeof rows>();
  for (const r of rows) byRecipe.set(r.recipeId, [...(byRecipe.get(r.recipeId) ?? []), r]);
  const out: Matter[] = [];
  for (const lines of byRecipe.values()) {
    const me = lines.find((l) => l.ingredientId === ingredientId);
    if (!me) continue;
    const ml = (l: (typeof lines)[number]) => (l.optional || l.category === "garnish" ? 0 : lineVolumeMl(l.amount, l.unit as Unit));
    const mine = ml(me);
    const total = lines.reduce((s, l) => s + ml(l), 0);
    const mixer = lines.filter((l) => l.category === "mixer").sort((a, b) => ml(b) - ml(a))[0];
    const juice = lines.find((l) => l.category === "juice" && ml(l) > 0);
    const base = { recipeId: me.recipeId, drink: me.drink };
    if (mixer && ml(mixer) >= mine) out.push({ ...base, note: `${mixer.name} leads`, verdict: "Budget is fine", score: 0 });
    else if (juice) out.push({ ...base, note: /lime|lemon|grapefruit|orange|citrus/i.test(juice.name) ? "Citrus covers it" : `${juice.name} covers it`, verdict: "Mid is plenty", score: 1 });
    else if (me.method === "stirred" || (total > 0 && mine / total >= 0.5)) out.push({ ...base, note: `Shows off the ${me.name}`, verdict: "Top or Mid", score: 2 });
    else out.push({ ...base, note: "Shares the stage", verdict: "Mid is plenty", score: 1 });
  }
  return out.sort((a, b) => b.score - a.score || a.drink.localeCompare(b.drink));
}

/** Which shelf to buy from, for the drinks we actually make. */
export function bestTier(matters: Matter[]): Tier {
  if (!matters.length) return "mid";
  const top = Math.max(...matters.map((m) => m.score));
  if (top === 0) return "budget";
  if (top === 1) return "mid";
  return matters.filter((m) => m.score === 2).length * 2 > matters.length ? "top" : "mid";
}

/** Our own bottle photo for a pick, when the brand on our bottle matches it. */
function ownPhotos(ingredientId: number, d?: Db): { brand: string; photo: string }[] {
  return db(d)
    .select({ brand: bottles.brand, photo: bottles.photo })
    .from(bottles)
    .where(and(eq(bottles.ingredientId, ingredientId), isNotNull(bottles.photo), isNotNull(bottles.brand)))
    .all() as { brand: string; photo: string }[];
}

const words = (s: string): string[] => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[a-z0-9]+/g) ?? [];
export function sameBrand(pick: string, ours: string): boolean {
  const a = words(pick)[0];
  return Boolean(a && a.length > 2 && words(ours).includes(a));
}

/** The guide for one ingredient: from the saved copy, or asked fresh (and saved) when there's none or it's old. */
export async function getGuide(ingredientId: number, opts: { refresh?: boolean } = {}, d?: Db): Promise<Guide | { error: string }> {
  const conn = db(d);
  const ing = conn.select({ id: ingredients.id, name: ingredients.name, category: ingredients.category }).from(ingredients).where(eq(ingredients.id, ingredientId)).get();
  if (!ing) return { error: "That bottle isn't on our list." };
  if (!GUIDE_CATEGORIES.has(ing.category)) return { error: "No buying guide for this one." };
  let saved = conn.select().from(buyingGuides).where(eq(buyingGuides.ingredientId, ingredientId)).get();
  const stale = saved && Date.now() - Date.parse(saved.createdAt) > STALE_DAYS * 86_400_000;
  if (!saved || stale || opts.refresh) {
    if (!labelReadingEnabled()) {
      if (!saved) return { error: "The buying guide needs the Claude key, which isn't set on the server." };
    } else {
      try {
        const picks = await askPicks(ing.name, ing.category);
        const row = { ingredientId, picks: JSON.stringify(picks), createdAt: new Date().toISOString() };
        conn.insert(buyingGuides).values(row).onConflictDoUpdate({ target: buyingGuides.ingredientId, set: { picks: row.picks, createdAt: row.createdAt } }).run();
        saved = row;
      } catch (e) {
        if (!saved) return { error: e instanceof Error ? e.message : "The guide didn't load. Try again." };
      }
    }
  }
  const picks = parsePicks({ picks: JSON.parse(saved!.picks) });
  if (!picks) return { error: "The saved guide is damaged. Tap Refresh." };
  const mine = ownPhotos(ingredientId, d);
  const matters = whereItMatters(ingredientId, d);
  return {
    ingredient: { id: ing.id, name: ing.name },
    picks: picks.map((p) => ({ ...p, photo: mine.find((b) => sameBrand(p.brand, b.brand))?.photo ?? null })),
    asOf: saved!.createdAt.slice(0, 10),
    best: bestTier(matters),
    matters,
  };
}

/** Saves a guide directly (tests, or a guide we already have). */
export function saveGuide(ingredientId: number, picks: Pick[], createdAt = new Date().toISOString(), d?: Db): void {
  db(d)
    .insert(buyingGuides)
    .values({ ingredientId, picks: JSON.stringify(picks), createdAt })
    .onConflictDoUpdate({ target: buyingGuides.ingredientId, set: { picks: JSON.stringify(picks), createdAt } })
    .run();
}
