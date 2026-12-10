"use server";

import { revalidatePath } from "next/cache";
import { clearMade, markMade, setBottleMl } from "@/server/prep";

export async function saveBottleSize(ml: number) {
  setBottleMl(Number(ml));
  revalidatePath("/recipes", "layout");
}

/** `today` is the phone's local date (YYYY-MM-DD), so evenings don't count as tomorrow. */
export async function madeBatch(slug: string, today: string) {
  if (typeof slug !== "string" || !markMade(slug, String(today))) throw new Error("Not found");
  revalidatePath("/", "layout");
}

export async function usedUp(slug: string) {
  if (typeof slug !== "string" || !clearMade(slug)) throw new Error("Not found");
  revalidatePath("/", "layout");
}
