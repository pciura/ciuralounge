import { findIngredientByName, ingredientNames, listBar, listGlasses } from "@/server/bar";
import { identifyGlass, labelReadingEnabled, readBottleLabel } from "@/server/label";
import { labelImage } from "@/server/photos";
import { json, photoFrom, sameOrigin } from "../shared";

/** Reads a bottle label, or recognises a glass, from a photo. Saves nothing. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Not allowed." }, 403);
  if (!labelReadingEnabled()) return json({ enabled: false });
  const form = await req.formData();
  const kind = form.get("kind");
  if (kind !== "bottle" && kind !== "glass") return json({ error: "Bad request." }, 400);
  const bytes = await photoFrom(form);
  if (typeof bytes === "string") return json({ error: bytes }, 400);

  let jpeg: Buffer;
  try {
    jpeg = await labelImage(bytes);
  } catch {
    return json({ error: "That file doesn't look like a photo." }, 400);
  }
  try {
    if (kind === "bottle") {
      const guess = await readBottleLabel(jpeg, ingredientNames());
      const matchId = guess.match ? (findIngredientByName(guess.match)?.id ?? null) : null;
      // Bottles we already have of that kind, so the sheet can ask "another one, or this one?"
      const existing = matchId
        ? (listBar().flatMap((g) => g.items).find((i) => i.id === matchId)?.bottles ?? []).map((b) => ({ id: b.id, brand: b.brand }))
        : [];
      return json({ enabled: true, bottle: { ...guess, matchId, existing } });
    }
    const glasses = listGlasses();
    const guess = await identifyGlass(jpeg, glasses.map((g) => g.name));
    const match = glasses.find((g) => g.name === guess.match);
    return json({ enabled: true, glass: { matchId: match?.id ?? null, description: guess.description } });
  } catch (e) {
    console.error("label reading failed:", e instanceof Error ? e.name : "error");
    return json({ enabled: true, error: "Couldn't read that one. Fill it in below." });
  }
}
