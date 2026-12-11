"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentPerson } from "@/server/people";
import { cleanRecipe, saveRecipe } from "@/server/recipes";
import { fillItIn, foundToForm, inspireMe, INSPIRE_CHIPS, type FoundDrink, type InspireChip } from "@/server/web-lookup";

/** "Fill It In" on the recipe form. */
export async function lookUpDrink(name: string) {
  return fillItIn(String(name ?? ""));
}

/** "Inspire Me": three ideas from the web. */
export async function inspire(wish: string, chip: string | null) {
  const c = chip && chip in INSPIRE_CHIPS ? (chip as InspireChip) : null;
  return inspireMe(String(wish ?? ""), c);
}

/** Saves an Inspire Me idea to our recipes, then opens it (or goes straight to Make It). */
export async function saveIdea(idea: FoundDrink, then: "recipe" | "make"): Promise<{ error: string } | undefined> {
  const clean = cleanRecipe(foundToForm(idea));
  if (!clean.ok) return { error: clean.error };
  const me = await currentPerson();
  const saved = saveRecipe(null, clean.recipe, clean.lines, me?.id ?? null);
  if (!saved.ok) return { error: saved.error };
  revalidatePath("/", "layout");
  redirect(then === "make" ? `/recipes/${saved.id}/make` : `/recipes/${saved.id}`);
}
