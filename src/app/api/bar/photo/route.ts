import { revalidatePath } from "next/cache";
import { addBottle, setBottlePhoto, setGlassPhoto } from "@/server/bar";
import { setRecipePhoto } from "@/server/recipes";
import { deletePhoto, parseCrop, recropPhoto, storePhoto } from "@/server/photos";
import { getRecipePhoto } from "@/server/recipes";
import { json, photoFrom, sameOrigin, toId } from "../shared";

/**
 * Photos for the bar:
 * - kind=bottle, id=<bottle>: add, replace or remove that bottle's photo
 * - kind=ingredient, id=<ingredient>: a first bottle of that ingredient, with this photo
 * - kind=glass, id=<glass>: the glass's photo (also marks it owned)
 * - kind=drink, id=<recipe>: the drink's one photo (a new one replaces the old)
 * A drink photo can carry crop={x,y,w,h} (fractions) for its square; recrop=1 with a crop moves the square of the current photo.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Not allowed." }, 403);
  const form = await req.formData();
  const kind = form.get("kind");
  const id = toId(form.get("id"));
  if ((kind !== "bottle" && kind !== "glass" && kind !== "ingredient" && kind !== "drink") || !id) return json({ error: "Bad request." }, 400);

  if (form.get("remove") === "1") {
    if (kind === "ingredient") return json({ error: "Bad request." }, 400);
    const { found, old } = setPhoto(kind, id, null);
    if (!found) return json({ error: "Not found." }, 404);
    await deletePhoto(old);
    revalidatePath(kind === "drink" ? "/" : "/bar", kind === "drink" ? "layout" : "page");
    return json({ photo: null });
  }

  const crop = kind === "drink" ? parseCrop(form.get("crop")) : null;
  if (form.get("recrop") === "1") {
    if (kind !== "drink" || !crop) return json({ error: "Bad request." }, 400);
    const current = getRecipePhoto(id);
    const key = current ? await recropPhoto(current, crop) : null;
    if (!key) return json({ error: "That photo is gone. Add it again." }, 404);
    setRecipePhoto(id, key);
    await deletePhoto(current);
    revalidatePath("/", "layout");
    return json({ photo: key });
  }

  const bytes = await photoFrom(form);
  if (typeof bytes === "string") return json({ error: bytes }, 400);
  let key: string;
  try {
    key = await storePhoto(kind === "glass" ? "g" : kind === "drink" ? "d" : "b", id, bytes, crop);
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

  const { found, old } = setPhoto(kind, id, key);
  if (!found) {
    await deletePhoto(key);
    return json({ error: "Not found." }, 404);
  }
  await deletePhoto(old);
  revalidatePath(kind === "drink" ? "/" : "/bar", kind === "drink" ? "layout" : "page");
  return json({ photo: key });
}

function setPhoto(kind: "bottle" | "glass" | "drink", id: number, key: string | null) {
  if (kind === "bottle") return setBottlePhoto(id, key);
  if (kind === "glass") return setGlassPhoto(id, key);
  return setRecipePhoto(id, key);
}
