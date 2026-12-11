import { revalidatePath } from "next/cache";
import { deletePhoto, storePhoto } from "@/server/photos";
import { addStoryPhoto, STORY_PHOTOS_MAX } from "@/server/story";
import { json, photoFrom, sameOrigin } from "../../bar/shared";

/** Adds a photo to "Our Story" (stage=progress or finished). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Not allowed." }, 403);
  const form = await req.formData();
  const stage = form.get("stage") === "progress" ? "progress" : "finished";
  const bytes = await photoFrom(form);
  if (typeof bytes === "string") return json({ error: bytes }, 400);
  let key: string;
  try {
    key = await storePhoto("s", 1, bytes);
  } catch {
    return json({ error: "That file doesn't look like a photo." }, 400);
  }
  const id = addStoryPhoto(key, stage);
  if (!id) {
    await deletePhoto(key);
    return json({ error: `That's the most photos (${STORY_PHOTOS_MAX}). Remove one first.` }, 400);
  }
  revalidatePath("/bar");
  return json({ id, photo: key });
}
