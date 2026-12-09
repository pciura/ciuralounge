import { revalidatePath } from "next/cache";
import { setGlassPhoto, setIngredientPhoto } from "@/server/bar";
import { deletePhoto, storePhoto } from "@/server/photos";
import { json, photoFrom, sameOrigin, toId } from "../shared";

/** Add, replace or remove the photo of one bottle or glass. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Not allowed." }, 403);
  const form = await req.formData();
  const kind = form.get("kind");
  const id = toId(form.get("id"));
  if ((kind !== "bottle" && kind !== "glass") || !id) return json({ error: "Bad request." }, 400);
  const set = kind === "bottle" ? setIngredientPhoto : setGlassPhoto;

  if (form.get("remove") === "1") {
    const { found, old } = set(id, null);
    if (!found) return json({ error: "Not found." }, 404);
    await deletePhoto(old);
    revalidatePath("/bar");
    return json({ photo: null });
  }

  const bytes = await photoFrom(form);
  if (typeof bytes === "string") return json({ error: bytes }, 400);
  let key: string;
  try {
    key = await storePhoto(kind === "bottle" ? "b" : "g", id, bytes);
  } catch {
    return json({ error: "That file doesn't look like a photo." }, 400);
  }
  const { found, old } = set(id, key);
  if (!found) {
    await deletePhoto(key);
    return json({ error: "Not found." }, 404);
  }
  await deletePhoto(old);
  revalidatePath("/bar");
  return json({ photo: key });
}
