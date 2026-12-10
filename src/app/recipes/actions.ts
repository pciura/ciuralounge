"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deletePhoto } from "@/server/photos";
import { markOut } from "@/server/bar";
import { clearMade, markMade, setBottleMl } from "@/server/prep";
import { cleanRecipe, deleteRecipe, saveRecipe, setFavorite } from "@/server/recipes";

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

export async function toggleFavorite(recipeId: number, favorite: boolean) {
  const id = Number(recipeId);
  if (!Number.isInteger(id) || id < 1) throw new Error("Bad id");
  setFavorite(id, Boolean(favorite));
  revalidatePath("/recipes", "layout");
}

export type SaveRecipeResult = { error: string } | undefined;

/** Saves the add/edit form (sent as plain data), then opens the recipe. */
export async function saveRecipeForm(id: number | null, data: unknown): Promise<SaveRecipeResult> {
  const recipeId = id == null ? null : Number(id);
  if (recipeId != null && (!Number.isInteger(recipeId) || recipeId < 1)) return { error: "That recipe is gone." };
  const clean = cleanRecipe(data);
  if (!clean.ok) return { error: clean.error };
  const saved = saveRecipe(recipeId, clean.recipe, clean.lines, null);
  if (!saved.ok) return { error: saved.error };
  revalidatePath("/", "layout");
  redirect(`/recipes/${saved.id}`);
}

export async function removeRecipe(recipeId: number) {
  const id = Number(recipeId);
  if (!Number.isInteger(id) || id < 1) throw new Error("Bad id");
  const { photo } = deleteRecipe(id);
  if (photo) await deletePhoto(photo);
  revalidatePath("/", "layout");
  redirect("/recipes");
}

/** "I'm out of this" from a recipe: the ingredient goes out of stock and its bottles count as finished. */
export async function outOfThis(ingredientId: number) {
  const id = Number(ingredientId);
  if (!Number.isInteger(id) || id < 1) throw new Error("Bad id");
  const { found, photos } = markOut(id);
  if (!found) throw new Error("Not found");
  await Promise.all(photos.map((p) => deletePhoto(p)));
  revalidatePath("/", "layout");
}
