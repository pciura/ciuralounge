import { revalidatePath } from "next/cache";
import { addBottle, setBottlePhoto, setGlassPhoto } from "@/server/bar";
import { deletePhoto, storePhoto } from "@/server/photos";
import { json, photoFrom, sameOrigin, toId } from "../shared";

/**
 * Photos for the bar:
 * - kind=bottle, id=<bottle>: add, replace or remove that bottle's photo
 * - kind=ingredient, id=<ingredient>: a first bottle of that ingredient, with this photo
 * - kind=glass, id=<glass>: the glass's photo (also marks it owned)
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Not allowed." }, 403);
  const form = await req.formData();
  const kind = form.get("kind");
  const id = toId(form.get("id"));
  if ((kind !== "bottle" && kind !== "glass" && kind !== "ingredient") || !id) return json({ error: "Bad request." }, 400);

  if (form.get("remove") === "1") {
    if (kind === "ingredient") return json({ error: "Bad request." }, 400);
    const { found, old } = kind === "bottle" ? setBottlePhoto(id, null) : setGlassPhoto(id, null);
    if (!found) return json({ error: "Not found." }, 404);
    await deletePhoto(old);
    revalidatePath("/bar");
    return json({ photo: null });
  }

  const bytes = await photoFrom(form);
  if (typeof bytes === "string") return json({ error: bytes }, 400);
  let key: string;
  try {
    key = await storePhoto(kind === "glass" ? "g" : "b", id, bytes);
  } catch {
    return json({ error: "That file doesn't look like a photo." }, 400);
  }

  if (kind === "ingredient") {
    const bottleId = addBottle(id, { photo: key });
    if (!bottleId) {
      await deletePhoto(key);
      return json({ error: "Not found." }, 404);
    }
    revalidatePath("/bar");
    return json({ photo: key, bottleId });
  }

  const { found, old } = kind === "bottle" ? setBottlePhoto(id, key) : setGlassPhoto(id, key);
  if (!found) {
    await deletePhoto(key);
    return json({ error: "Not found." }, 404);
  }
  await deletePhoto(old);
  revalidatePath("/bar");
  return json({ photo: key });
}
