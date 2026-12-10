import Anthropic from "@anthropic-ai/sdk";
import { INGREDIENT_CATEGORIES } from "./db/schema";

/**
 * Reads a bottle label (or recognises a glass) from a photo with Claude.
 * Only the photo and our list of bar names are sent; nothing about anyone.
 * Off unless ANTHROPIC_API_KEY is set.
 */
export const labelReadingEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

const MODEL = "claude-opus-5-5";

export type BottleGuess = {
  brand: string;
  name: string;
  category: (typeof INGREDIENT_CATEGORIES)[number];
  abv: number | null;
  match: string | null;
};

export type GlassGuess = { match: string | null; description: string };

let client: Anthropic | undefined;
const api = () => (client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 }));

async function ask(jpeg: Buffer | null, prompt: string, schema: Record<string, unknown>): Promise<unknown> {
  const response = await api().beta.messages.create({
    model: MODEL,
    max_tokens: 2000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [
      {
        role: "user",
        content: [
          ...(jpeg ? [{ type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data: jpeg.toString("base64") } }] : []),
          { type: "text", text: prompt },
        ],
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined this one.");
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No answer from label reading.");
  return JSON.parse(text.text);
}

/** A text-only question with a JSON answer in the given shape (used by the buying guide). */
export const askJson = (prompt: string, schema: Record<string, unknown>) => ask(null, prompt, schema);

/** What bottle is this? `names` is our bar list, so it can say which one it is. */
export async function readBottleLabel(jpeg: Buffer, names: string[]): Promise<BottleGuess> {
  const prompt = [
    "This is a photo of a bottle from our home bar. Read the label.",
    'brand: the product as printed, e.g. "Espolòn Blanco" or "Luxardo Maraschino" (empty if unreadable).',
    'name: the generic ingredient a cocktail recipe would call for, e.g. "Blanco Tequila", "Cachaça", "Maraschino Liqueur", "Sweet Vermouth". Always the specific kind of drink, never just a category word like "Spirit" or "Liqueur".',
    "category: the best fit.",
    "abv: the alcohol % by volume printed on the label, or 0 if not shown and not well known.",
    "match: if the bottle is one of the items in this list, that item's exact text; otherwise empty.",
    `List: ${names.join("; ")}`,
  ].join("\n");
  const raw = (await ask(jpeg, prompt, {
    type: "object",
    additionalProperties: false,
    required: ["brand", "name", "category", "abv", "match"],
    properties: {
      brand: { type: "string" },
      name: { type: "string" },
      category: { type: "string", enum: [...INGREDIENT_CATEGORIES] },
      abv: { type: "number" },
      match: { type: "string" },
    },
  })) as Record<string, unknown>;
  return parseBottle(raw, names);
}

/** Checks and tidies the answer so nothing odd reaches the screen or database. */
export function parseBottle(raw: Record<string, unknown>, names: string[]): BottleGuess {
  const str = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, 60) : "");
  const category = (INGREDIENT_CATEGORIES as readonly string[]).includes(raw.category as string)
    ? (raw.category as BottleGuess["category"])
    : "other";
  const abvNum = typeof raw.abv === "number" ? Math.round(raw.abv * 10) / 10 : 0;
  const m = str(raw.match).toLowerCase();
  const match = names.find((n) => n.toLowerCase() === m) ?? null;
  return {
    brand: str(raw.brand),
    name: match ?? str(raw.name),
    category,
    abv: abvNum > 0 && abvNum <= 100 ? abvNum : null,
    match,
  };
}

/** Which of our glass types is this? */
export async function identifyGlass(jpeg: Buffer, names: string[]): Promise<GlassGuess> {
  const raw = (await ask(
    jpeg,
    [
      "This is a photo of a drinking glass from our home bar.",
      "match: which of these glass types it is, using the exact text, or empty if none fits.",
      "description: a few words describing it, e.g. \"etched crystal coupe\".",
      `Types: ${names.join("; ")}`,
    ].join("\n"),
    {
      type: "object",
      additionalProperties: false,
      required: ["match", "description"],
      properties: { match: { type: "string" }, description: { type: "string" } },
    },
  )) as Record<string, unknown>;
  const m = typeof raw.match === "string" ? raw.match.trim().toLowerCase() : "";
  return {
    match: names.find((n) => n.toLowerCase() === m) ?? null,
    description: typeof raw.description === "string" ? raw.description.trim().slice(0, 80) : "",
  };
}
