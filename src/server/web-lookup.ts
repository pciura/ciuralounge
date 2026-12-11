import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";
import { asc, desc, eq, sql } from "drizzle-orm";
import { dataDir, getDb, type Db } from "./db";
import { glasses, ICE, INGREDIENT_CATEGORIES, ingredients, METHODS, recipes, RIMS, UNITS } from "./db/schema";
import { TASTES } from "@/lib/tastes";
import { titleCase } from "@/lib/title-case";

/**
 * "Fill It In" and "Inspire Me": Claude searches the web for a drink, or for new ideas.
 * Sent: the drink name or the description typed, plus our ingredient and glass names (so it uses our spelling).
 * Nothing about anyone. Off unless the web lookup key is set on the server (its own key, with its own spend limit).
 */
export const WEB_KEY_VAR = "ANTHROPIC_WEB_API_KEY";

/**
 * The key can also be pasted in the app (Bartender only). It's kept in a file only the app can read,
 * next to the database but not in it, so it never lands in backups or the export, and it's never shown again.
 */
const keyFile = () => path.join(dataDir(), "secrets", "web-api-key");
function savedKey(): string | null {
  try {
    const k = fs.readFileSync(keyFile(), "utf8").trim();
    return k || null;
  } catch {
    return null;
  }
}
/** The key in use: one pasted in the app wins over the server's .env. */
const webKey = (): string | null => savedKey() ?? (process.env[WEB_KEY_VAR] || null);
export const webLookupEnabled = () => Boolean(webKey());

export type KeyStatus = { set: boolean; from: "app" | "server" | null; last4: string | null };
export function webKeyStatus(): KeyStatus {
  const app = savedKey();
  const k = app ?? (process.env[WEB_KEY_VAR] || null);
  return { set: Boolean(k), from: app ? "app" : k ? "server" : null, last4: k ? k.slice(-4) : null };
}

/** Looks like an Anthropic API key: no spaces, sensible length. */
export const looksLikeKey = (k: string) => /^sk-ant-[A-Za-z0-9_-]{20,300}$/.test(k);

/** Checks the key works (one tiny call that lists models), then keeps it. */
export async function saveWebKey(raw: string): Promise<{ ok: true; last4: string } | { error: string }> {
  const k = String(raw ?? "").trim();
  if (!looksLikeKey(k)) return { error: "That doesn't look like an API key. Anthropic keys start with sk-ant-." };
  try {
    await new Anthropic({ apiKey: k, timeout: 20_000, maxRetries: 0 }).models.list({ limit: 1 });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return { error: "Anthropic didn't accept that key. Check it and paste it again." };
    return { error: "Couldn't reach Anthropic to check the key. Try again in a moment." };
  }
  writeKeyFile(k);
  return { ok: true, last4: k.slice(-4) };
}

/** Writes the key file, readable only by the app's own user. */
export function writeKeyFile(k: string): void {
  fs.mkdirSync(path.dirname(keyFile()), { recursive: true, mode: 0o700 });
  const tmp = `${keyFile()}.tmp`;
  fs.writeFileSync(tmp, k, { mode: 0o600 });
  fs.renameSync(tmp, keyFile());
  client = undefined;
}

/** Forgets the key pasted in the app (the server's .env one, if any, is used again). */
export function removeWebKey(): void {
  fs.rmSync(keyFile(), { force: true });
  client = undefined;
}

const MODEL = "claude-opus-5-5";
const FAMILIES = ["Sour", "Spirit-forward", "Highball", "Spritz", "Sparkling", "Tiki", "After dinner", "Other"] as const;
const TASTE_KEYS = TASTES.map((t) => t.key);

const db = (d?: Db) => d ?? getDb().db;
let client: Anthropic | undefined;
let clientKey: string | null = null;
/** A client for the current key (made again when the key changes, so no restart is needed). */
function api(): Anthropic {
  const k = webKey();
  if (!client || clientKey !== k) {
    client = new Anthropic({ apiKey: k ?? undefined, timeout: 120_000, maxRetries: 1 });
    clientKey = k;
  }
  return client;
}

export type Source = { title: string; url: string };
export type FoundLine = { name: string; amount: number | null; unit: (typeof UNITS)[number]; optional: boolean; category: (typeof INGREDIENT_CATEGORIES)[number]; abv: number; inBar: boolean };
export type FoundDrink = {
  name: string;
  /** e.g. "Sam Ross · 2008 · Equal-parts sour", or for an idea "A smoky Negroni". */
  byline: string;
  about: string;
  glass: string | null;
  method: (typeof METHODS)[number];
  ice: (typeof ICE)[number];
  rim: (typeof RIMS)[number];
  rimNote: string | null;
  garnish: string | null;
  family: string | null;
  tastes: string[];
  steps: string[];
  lines: FoundLine[];
  sources: Source[];
};

// ---- the two calls: research on the web, then tidy the notes into our recipe shape

/** Searches the web and writes notes. Returns the notes and the pages they came from (cited ones first). */
async function research(prompt: string): Promise<{ notes: string; sources: Source[] }> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }];
  let notes = "";
  const cited: Source[] = [];
  const found: Source[] = [];
  for (let turn = 0; turn < 4; turn++) {
    const res = await api().messages.create({
      model: MODEL,
      max_tokens: 6000,
      output_config: { effort: "low" },
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 4 }],
      messages,
    });
    for (const b of res.content) {
      if (b.type === "text") {
        notes += b.text;
        for (const c of b.citations ?? []) if (c.type === "web_search_result_location") cited.push({ title: c.title ?? "", url: c.url });
      } else if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
        for (const r of b.content) found.push({ title: r.title, url: r.url });
      }
    }
    if (res.stop_reason === "refusal") throw new Error("Claude declined this one.");
    if (res.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: res.content });
  }
  if (!notes.trim()) throw new Error("Nothing came back from the web. Try again.");
  return { notes, sources: cleanSources([...cited, ...found]) };
}

async function structure(task: string, notes: string, schema: Record<string, unknown>): Promise<unknown> {
  const res = await api().messages.create({
    model: MODEL,
    max_tokens: 6000,
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: `${task}\n\n<notes>\n${notes}\n</notes>` }],
  });
  if (res.stop_reason === "refusal") throw new Error("Claude declined this one.");
  const text = res.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No answer came back. Try again.");
  return JSON.parse(text.text);
}

// ---- what we tell Claude about our bar (names only)

function barContext(d?: Db) {
  const conn = db(d);
  const ings = conn.select({ name: ingredients.name, inStock: ingredients.inStock }).from(ingredients).orderBy(asc(ingredients.name)).all();
  const gl = conn.select({ name: glasses.name }).from(glasses).orderBy(asc(glasses.id)).all().map((g) => g.name);
  return { ings, glasses: gl };
}

const DRINK_RULES = (glassNames: string[], ingNames: string[]) =>
  [
    "Recipe rules:",
    "- Amounts in US bar measures (oz, dashes, barspoons). amount is a number (0.75 for ¾ oz), or 0 when there is no amount (e.g. top up).",
    "- Ingredient names: when an ingredient is the same thing as one in OUR INGREDIENTS, use that exact name. Otherwise a short generic name a recipe would call for (\"Amaro Nonino\", \"Mezcal\"), never a brand unless the drink needs that brand.",
    "- Garnish goes in garnish, not in lines. category and abv (% alcohol, 0 if none) describe each ingredient.",
    `- glass: one of OUR GLASSES, exact text, or empty: ${glassNames.join("; ")}.`,
    "- steps: 2 to 5 short method steps.",
    "- tastes: one to three of the allowed words. family: the closest one.",
    `OUR INGREDIENTS: ${ingNames.join("; ")}`,
  ].join("\n");

const drinkSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "byline", "about", "glass", "method", "ice", "rim", "rimNote", "garnish", "family", "tastes", "steps", "lines"],
  properties: {
    name: { type: "string" },
    byline: { type: "string" },
    about: { type: "string" },
    glass: { type: "string" },
    method: { type: "string", enum: [...METHODS] },
    ice: { type: "string", enum: [...ICE] },
    rim: { type: "string", enum: [...RIMS] },
    rimNote: { type: "string" },
    garnish: { type: "string" },
    family: { type: "string", enum: [...FAMILIES] },
    tastes: { type: "array", items: { type: "string", enum: TASTE_KEYS } },
    steps: { type: "array", items: { type: "string" } },
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "amount", "unit", "optional", "category", "abv"],
        properties: {
          name: { type: "string" },
          amount: { type: "number" },
          unit: { type: "string", enum: [...UNITS] },
          optional: { type: "boolean" },
          category: { type: "string", enum: [...INGREDIENT_CATEGORIES] },
          abv: { type: "number" },
        },
      },
    },
  },
} as const;

// ---- checking what comes back, so nothing odd reaches the screen

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);

export function cleanSources(list: Source[]): Source[] {
  const out: Source[] = [];
  const hosts = new Set<string>();
  for (const s of list) {
    try {
      const u = new URL(s.url);
      if (u.protocol !== "https:" && u.protocol !== "http:") continue;
      const host = u.hostname.replace(/^www\./, "");
      if (hosts.has(host)) continue;
      hosts.add(host);
      out.push({ title: siteName(host), url: u.toString().slice(0, 500) });
    } catch {
      /* not a link */
    }
    if (out.length === 3) break;
  }
  return out;
}

const KNOWN_SITES: Record<string, string> = {
  "diffordsguide.com": "Difford's",
  "punchdrink.com": "Punch",
  "liquor.com": "Liquor.com",
  "imbibemagazine.com": "Imbibe",
  "imbibe.com": "Imbibe",
  "en.wikipedia.org": "Wikipedia",
  "youtube.com": "YouTube",
  "seriouseats.com": "Serious Eats",
  "kindredcocktails.com": "Kindred",
  "cocktailsdistilled.com": "Cocktails Distilled",
};
/** A short name for a site chip: "Difford's", "Punch", or the domain without its ending. */
export function siteName(host: string): string {
  if (KNOWN_SITES[host]) return KNOWN_SITES[host];
  const base = host.split(".").slice(-2, -1)[0] ?? host;
  return (base.charAt(0).toUpperCase() + base.slice(1)).slice(0, 18);
}

/** Tidies one drink from Claude and marks which ingredients are in our bar. Null if it's unusable. */
export function cleanDrink(raw: unknown, bar: { name: string; inStock: boolean }[], glassNames: string[], sources: Source[]): FoundDrink | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = titleCase(str(r.name, 60));
  if (!name) return null;
  const byName = new Map(bar.map((b) => [b.name.toLowerCase(), b]));
  const seen = new Set<string>();
  const lines: FoundLine[] = [];
  for (const l of (Array.isArray(r.lines) ? r.lines : []).slice(0, 12) as Record<string, unknown>[]) {
    const typed = str(l?.name, 60);
    if (!typed) continue;
    const ours = byName.get(typed.toLowerCase());
    const lineName = ours?.name ?? titleCase(typed);
    if (seen.has(lineName.toLowerCase())) continue;
    seen.add(lineName.toLowerCase());
    const amount = Number(l.amount);
    const abv = Number(l.abv);
    lines.push({
      name: lineName,
      amount: Number.isFinite(amount) && amount > 0 && amount <= 1000 ? Math.round(amount * 100) / 100 : null,
      unit: pick(UNITS, l.unit, "oz"),
      optional: l.optional === true,
      category: pick(INGREDIENT_CATEGORIES, l.category, "other"),
      abv: Number.isFinite(abv) ? Math.min(100, Math.max(0, Math.round(abv))) : 0,
      inBar: Boolean(ours?.inStock),
    });
  }
  if (!lines.length) return null;
  const glass = glassNames.find((g) => g.toLowerCase() === str(r.glass, 40).toLowerCase()) ?? null;
  const rim = pick(RIMS, r.rim, "none");
  return {
    name,
    byline: str(r.byline, 60),
    about: str(r.about, 600),
    glass,
    method: pick(METHODS, r.method, "shaken"),
    ice: pick(ICE, r.ice, "cubes"),
    rim,
    rimNote: rim === "none" ? null : str(r.rimNote, 40) || null,
    garnish: titleCase(str(r.garnish, 60)) || null,
    family: (FAMILIES as readonly string[]).includes(r.family as string) ? (r.family as string) : null,
    tastes: (Array.isArray(r.tastes) ? r.tastes : []).filter((t): t is string => TASTE_KEYS.includes(t as never)).slice(0, 3),
    steps: (Array.isArray(r.steps) ? r.steps : []).map((s) => str(s, 300)).filter(Boolean).slice(0, 8),
    lines,
    sources,
  };
}

// ---- Fill It In

/** Looks a drink up on the web and fills in the whole recipe. */
export async function fillItIn(drinkName: string, d?: Db): Promise<{ drink: FoundDrink } | { error: string }> {
  if (!webLookupEnabled()) return { error: "Web lookup isn't set up yet." };
  const name = str(drinkName, 60);
  if (name.length < 2) return { error: "Type the drink's name first." };
  const bar = barContext(d);
  try {
    const { notes, sources } = await research(
      [
        `Look up the cocktail "${name}" on the web for a home bartender.`,
        "Check two or three reputable cocktail sources (e.g. Difford's Guide, Punch, Liquor.com, Imbibe) and give the classic or most widely accepted spec.",
        "Write short notes: who created it and when, the exact spec in oz, glass, method, ice, garnish, any rim, and two or three sentences of history and what it tastes like.",
        "If sources disagree, go with the most common spec. If you can't find this drink, say so plainly.",
      ].join("\n"),
    );
    const raw = await structure(
      [
        "Turn these research notes into one cocktail recipe. If the notes say the drink wasn't found, return an empty name and no lines.",
        "byline: creator, year and style in under 45 characters, like \"Sam Ross · 2008 · Equal-parts sour\" (leave out what isn't known).",
        "about: two or three sentences of history and taste, under 300 characters, in plain friendly words.",
        DRINK_RULES(bar.glasses, bar.ings.map((i) => i.name)),
      ].join("\n"),
      notes,
      drinkSchema,
    );
    const drink = cleanDrink(raw, bar.ings, bar.glasses, sources);
    return drink ? { drink } : { error: `Couldn't find a recipe for ${titleCase(name)}. Check the spelling, or fill it in by hand.` };
  } catch (e) {
    return { error: friendly(e) };
  }
}

// ---- Inspire Me

export const INSPIRE_CHIPS = {
  have: "Only What We Have",
  twist: "Twist on a Favorite",
  season: "In Season",
  useup: "Use Up a Bottle",
} as const;
export type InspireChip = keyof typeof INSPIRE_CHIPS;

/** A bottle we have that few of our drinks use, for "Use Up a Bottle". */
function lonelyBottle(d?: Db): string | null {
  const row = db(d)
    .select({ name: ingredients.name, n: sql<number>`(select count(*) from recipe_ingredients ri where ri.ingredient_id = ${ingredients.id})` })
    .from(ingredients)
    .where(sql`${ingredients.inStock} = 1 and ${ingredients.category} in ('spirit','liqueur','wine','bitters')`)
    .orderBy(sql`2`, sql`random()`)
    .get();
  return row?.name ?? null;
}

/** Our favourite drinks (starred), for "Twist on a Favorite". */
function favorites(d?: Db): string[] {
  return db(d).select({ name: recipes.name }).from(recipes).where(eq(recipes.favorite, true)).orderBy(desc(recipes.id)).limit(8).all().map((r) => r.name);
}

/** Three new recipe ideas from the web, matched to our bar. */
export async function inspireMe(wish: string, chip: InspireChip | null, d?: Db, now = new Date()): Promise<{ ideas: FoundDrink[] } | { error: string }> {
  if (!webLookupEnabled()) return { error: "Web lookup isn't set up yet." };
  const text = str(wish, 160);
  if (!text && !chip) return { error: "Describe what you're in the mood for, or tap one of the ideas." };
  const bar = barContext(d);
  const have = bar.ings.filter((i) => i.inStock).map((i) => i.name);
  const ours = db(d).select({ name: recipes.name }).from(recipes).all().map((r) => r.name);
  const asks: string[] = [];
  if (text) asks.push(`They're in the mood for: "${text}".`);
  if (chip === "have") asks.push("Every idea must be makeable with only what's in their bar (plain water, ice, sugar and citrus fruit are fine).");
  if (chip === "twist") asks.push(`Make each idea a known riff or twist on one of their favourites: ${favorites(d).join("; ") || ours.slice(0, 10).join("; ")}.`);
  if (chip === "season") asks.push(`It's ${now.toLocaleString("en-US", { month: "long" })} in the northeastern US: suit the season.`);
  if (chip === "useup") {
    const b = lonelyBottle(d);
    if (b) asks.push(`Each idea should use ${b}, a bottle they have but rarely use.`);
  }
  try {
    const { notes, sources } = await research(
      [
        "A home bartender wants new cocktail ideas. Search the web (cocktail sites, bar menus, well-known bartenders) for real, published drinks that fit, and pick three good ones.",
        ...asks,
        `Prefer drinks they can make with their bar: ${have.join("; ")}. At most one missing bottle per idea.`,
        `Skip drinks they already have: ${ours.join("; ")}.`,
        "For each: name, what it's a riff on or its style, creator or source, the exact spec in oz, glass, method, ice, garnish, and one line on why it fits.",
      ].join("\n"),
    );
    const raw = (await structure(
      [
        "Turn these notes into exactly three cocktail recipes.",
        "byline: what it is in under 40 characters, like \"A smoky Negroni\" or \"Cynar, lemon and vermouth\".",
        "about: one or two sentences on where it comes from and why it fits, under 240 characters.",
        "source: for each idea, the index (0, 1 or 2) of the page in SOURCES it came from, or -1.",
        DRINK_RULES(bar.glasses, bar.ings.map((i) => i.name)),
        `SOURCES: ${sources.map((s, i) => `${i}: ${s.url}`).join("; ") || "none"}`,
      ].join("\n"),
      notes,
      {
        type: "object",
        additionalProperties: false,
        required: ["ideas"],
        properties: {
          ideas: {
            type: "array",
            items: { ...drinkSchema, required: [...drinkSchema.required, "source"], properties: { ...drinkSchema.properties, source: { type: "integer" } } },
          },
        },
      },
    )) as { ideas?: unknown[] };
    const known = new Set(ours.map((n) => n.toLowerCase()));
    const ideas = (Array.isArray(raw?.ideas) ? raw.ideas : [])
      .map((x) => {
        const src = sources[Number((x as { source?: unknown })?.source)];
        return cleanDrink(x, bar.ings, bar.glasses, src ? [src] : []);
      })
      .filter((x): x is FoundDrink => Boolean(x) && !known.has(x!.name.toLowerCase()))
      .slice(0, 3);
    return ideas.length ? { ideas } : { error: "No ideas came back that fit. Try describing it another way." };
  } catch (e) {
    return { error: friendly(e) };
  }
}

function friendly(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return "The web lookup key isn't working. Replace it in Who's Mixing, under Web Lookup Key.";
  if (e instanceof Anthropic.RateLimitError) return "Too many lookups at once, or the spend limit is reached. Try again later.";
  if (e instanceof Anthropic.APIConnectionTimeoutError) return "The lookup took too long. Try again.";
  if (e instanceof Anthropic.APIError) return "The web lookup didn't work this time. Try again.";
  return e instanceof Error && e.message.length < 120 ? e.message : "The web lookup didn't work this time. Try again.";
}

/** A found drink in the shape the recipe form saves (glass matched to ours by name; the first page as its source). */
export function foundToForm(f: FoundDrink, d?: Db) {
  const glass = f.glass ? db(d).select({ id: glasses.id, name: glasses.name }).from(glasses).all().find((g) => g.name === f.glass) : undefined;
  const src = f.sources[0];
  return {
    name: f.name,
    glassId: glass?.id ?? null,
    method: f.method,
    ice: f.ice,
    rim: f.rim,
    rimNote: f.rimNote,
    garnish: f.garnish,
    family: f.family,
    tastes: f.tastes,
    steps: f.steps,
    about: f.about,
    sourceType: src ? "website" : null,
    source: src?.title ?? null,
    sourceUrl: src?.url ?? null,
    notes: null,
    lines: f.lines.map((l) => ({ name: l.name, amount: l.amount, unit: l.unit, optional: l.optional, note: null, category: l.category, abv: l.abv })),
  };
}
