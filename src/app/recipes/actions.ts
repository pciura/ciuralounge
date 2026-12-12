"use server";

import { addRound, canHaveAnother, isDrinkerKey, tonightsTab, type Drinker } from "@/server/rounds";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deletePhoto } from "@/server/photos";
import { markOut } from "@/server/bar";
import { addSwap, removeSwap } from "@/server/makeable";
import { answerRequest, openRequestFor, requestDrink, withdrawRequest } from "@/server/requests";
import { currentPerson, listPeople } from "@/server/people";
import { deleteTasting, logTasting, rateTasting } from "@/server/tastings";
import { clearMade, markMade, setBottleMl } from "@/server/prep";
import { cleanRecipe, deleteRecipe, getRecipe, saveRecipe, setFavorite } from "@/server/recipes";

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

export type TastingResult = { error: string } | undefined;

/** Logs a drink we made, with the signed-in person's stars, then opens the recipe's log. */
export async function logTastingForm(input: { recipeId: number; madeBy: number; madeOn: string; stars: number | null; note: string }): Promise<TastingResult> {
  const me = await currentPerson();
  if (!me) return { error: "Pick who's mixing first." };
  const recipeId = Number(input?.recipeId);
  const res = logTasting({
    recipeId,
    madeBy: Number(input.madeBy),
    ratedBy: me.id,
    madeOn: String(input.madeOn),
    stars: input.stars == null ? null : Number(input.stars),
    note: typeof input.note === "string" ? input.note : null,
  });
  if (!res.ok) return { error: res.error };
  revalidatePath("/", "layout");
  redirect(`/recipes/${recipeId}#tasting-log`);
}

/**
 * Make It's "Mark as Made": logs that I made it today (it shows as Last Made and in the tasting log),
 * then opens the recipe at the new log entry, where stars are optional.
 */
export async function markMadeForm(recipeId: number, madeOn: string, drinker?: string | null): Promise<TastingResult> {
  const me = await currentPerson();
  if (!me) return { error: "Pick who's mixing first." };
  const id = ingredientId(recipeId);
  // House rules: the drink counts now, for whoever's picked on "Who's It For?" (mocktails are free).
  const r = getRecipe(id);
  if (r && !r.mocktail) {
    if (!isDrinkerKey(drinker)) return { error: "Tap who it's for first." };
    if (!addRound(me.id, id, "make", drinker)) return { error: `${tonightsTab().find((p) => p.key === drinker)?.name ?? "They"} has had three. Water next.` };
  }
  const res = logTasting({ recipeId: id, madeBy: me.id, ratedBy: me.id, madeOn: String(madeOn), stars: null, note: null });
  if (!res.ok) return { error: res.error };
  revalidatePath("/", "layout");
  redirect(`/recipes/${id}?made=${res.id}#tasting-log`);
}

/** Adds or changes my stars on one tasting. */
export async function rateTastingForm(tastingId: number, stars: number, note: string): Promise<TastingResult> {
  const me = await currentPerson();
  if (!me) return { error: "Pick who's mixing first." };
  if (!rateTasting(Number(tastingId), me.id, Number(stars), typeof note === "string" ? note : null)) return { error: "That didn't save. Try again." };
  revalidatePath("/", "layout");
}

export async function removeTasting(tastingId: number) {
  const id = Number(tastingId);
  if (!Number.isInteger(id) || id < 1) throw new Error("Bad id");
  deleteTasting(id);
  revalidatePath("/", "layout");
}

const ingredientId = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new Error("Bad id");
  return n;
};

/** Adds our own swap from the ingredient sheet on a recipe card. */
export async function addSwapForm(input: { fromId: number; toId: number; note: string; bothWays: boolean }): Promise<{ error?: string }> {
  const result = addSwap({
    fromId: ingredientId(input.fromId),
    toId: ingredientId(input.toId),
    note: typeof input.note === "string" ? input.note : null,
    bothWays: Boolean(input.bothWays),
  });
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return {};
}

export async function removeSwapForm(fromId: number, toId: number) {
  removeSwap(ingredientId(fromId), ingredientId(toId));
  revalidatePath("/", "layout");
}

/** "Could you make me this tonight?" Replaces any open request of mine. */
export async function requestThis(recipeId: number) {
  const me = await currentPerson();
  if (!me) throw new Error("Pick who you are first");
  requestDrink(ingredientId(recipeId), me.id);
  revalidatePath("/", "layout");
}

export async function takeBackRequest() {
  const me = await currentPerson();
  if (!me) throw new Error("Pick who you are first");
  withdrawRequest(me.id);
  revalidatePath("/", "layout");
}

/** Make It's "Serve It" on a request: now it's made (and counts as one of the asker's three). */
export async function serveRequest(requestId: number, madeOn?: string): Promise<{ error: string }> {
  const me = await currentPerson();
  if (!me) return { error: "Pick who you are first." };
  const r = openRequestFor(ingredientId(requestId), me.id);
  if (!r) return { error: "That request was already answered." };
  if (!answerRequest(r.id, me.id, "made")) {
    const name = listPeople().find((p) => p.id === r.requestedBy)?.name ?? "They";
    return { error: `${name} has had three tonight. Water next.` };
  }
  // Served counts as made too (Last Made and the tasting log); the asker can add stars later.
  if (typeof madeOn === "string") logTasting({ recipeId: r.recipeId, madeBy: me.id, ratedBy: me.id, madeOn, stars: null, note: null });
  revalidatePath("/", "layout");
  redirect("/");
}

/** Make It's "Who's It For?": picks who the drink is for. Nothing counts until Mark as Made. */
export async function pickDrinker(
  recipeId: number,
  roundId: number | null,
  key: string,
): Promise<{ roundId: number | null; selected: string; tab: Drinker[] } | { error: string }> {
  const me = await currentPerson();
  if (!me) return { error: "Pick who you are first." };
  if (!isDrinkerKey(key)) return { error: "Pick someone." };
  ingredientId(recipeId);
  if (!canHaveAnother(key)) return { error: `${tonightsTab().find((p) => p.key === key)?.name ?? "They"} has had three. Water next.` };
  return { roundId: null, selected: key, tab: tonightsTab() };
}

export async function notTonight(requestId: number) {
  const me = await currentPerson();
  if (!me) throw new Error("Pick who you are first");
  answerRequest(ingredientId(requestId), me.id, "declined");
  revalidatePath("/", "layout");
}
