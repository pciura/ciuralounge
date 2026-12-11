"use server";

import { revalidatePath } from "next/cache";
import { deletePhoto } from "@/server/photos";
import { removeStoryPhoto, saveStory, setStoryFraming, setStoryOrder, setStoryStage } from "@/server/story";
import { currentPerson } from "@/server/people";
import { parseFraming } from "@/lib/story-text";

const id = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new Error("Bad id");
  return n;
};

export async function saveStoryForm(body: string, about: string, fact: string, ps: string): Promise<{ error?: string }> {
  const res = saveStory({ body, about, fact, ps });
  if (!res.ok) return { error: res.error };
  revalidatePath("/bar");
  return {};
}

export async function moveStoryPhoto(photoId: number, stage: "progress" | "finished") {
  setStoryStage(id(photoId), stage === "progress" ? "progress" : "finished");
  revalidatePath("/bar");
}

export async function deleteStoryPhoto(photoId: number) {
  await deletePhoto(removeStoryPhoto(id(photoId)));
  revalidatePath("/bar");
}

/** Only the bartender arranges and frames the photos. */
async function bartenderOnly() {
  if ((await currentPerson())?.role !== "bartender") throw new Error("Only the bartender can arrange the photos.");
}

export async function arrangeStoryPhotos(ids: number[]) {
  await bartenderOnly();
  if (!Array.isArray(ids) || !setStoryOrder(ids.map(id))) throw new Error("The photos changed. Try again.");
  revalidatePath("/bar");
}

/** `framing` is JSON: a crop, {"whole":true}, or "" to go back to centred. */
export async function frameStoryPhoto(photoId: number, framing: string) {
  await bartenderOnly();
  setStoryFraming(id(photoId), framing ? parseFraming(framing) : null);
  revalidatePath("/bar");
}
