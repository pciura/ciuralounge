import { revalidatePath } from "next/cache";
import { saveBottle, setBottlePhoto } from "@/server/bar";
import { deletePhoto, storePhoto } from "@/server/photos";
import { json, photoFrom, sameOrigin, toId } from "../shared";

/**
 * Saves a bottle from the photo sheet: another bottle of a matching ingredient (the default),
 * a new photo of a bottle we already track, or a new ingredient. The photo goes on that bottle.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Not allowed." }, 403);
  const form = await req.formData();
  const abvRaw = String(form.get("abv") ?? "").trim();
  const result = saveBottle({
    matchId: toId(form.get("matchId")),
    replaceBottleId: toId(form.get("replaceBottleId")),
    name: String(form.get("name") ?? ""),
    brand: String(form.get("brand") ?? ""),
    category: String(form.get("category") ?? ""),
    abv: abvRaw === "" ? null : Number(abvRaw),
  });
  if (!result.ok) return json({ error: result.error }, 400);

  if (form.get("photo")) {
    const bytes = await photoFrom(form);
    if (typeof bytes !== "string") {
      try {
        const key = await storePhoto("b", result.bottleId, bytes);
        const { old } = setBottlePhoto(result.bottleId, key);
        await deletePhoto(old);
      } catch {
        // The bottle is saved; the photo can be added again from its row.
      }
    }
  }
  revalidatePath("/bar");
  return json({ id: result.bottleId });
}
