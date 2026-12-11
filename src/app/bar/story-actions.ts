"use server";

import { revalidatePath } from "next/cache";
import { deletePhoto } from "@/server/photos";
import { removeStoryPhoto, saveStory, setStoryStage } from "@/server/story";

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
