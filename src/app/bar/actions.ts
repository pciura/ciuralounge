"use server";

import { revalidatePath } from "next/cache";
import { addIngredient, finishBottle, setBottleLow, setGlassOwned, setInStock, setLow } from "@/server/bar";
import { deletePhoto } from "@/server/photos";

const id = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new Error("Bad id");
  return n;
};

export async function toggleStock(ingredientId: number, inStock: boolean) {
  setInStock(id(ingredientId), Boolean(inStock));
  revalidatePath("/bar");
}

export async function toggleLow(ingredientId: number, low: boolean) {
  setLow(id(ingredientId), Boolean(low));
  revalidatePath("/bar");
}

export async function toggleGlass(glassId: number, owned: boolean) {
  setGlassOwned(id(glassId), Boolean(owned));
  revalidatePath("/bar");
}

export type AddState = { error?: string; added?: string };

export async function addBottle(_prev: AddState, form: FormData): Promise<AddState> {
  const name = String(form.get("name") ?? "");
  const abvRaw = String(form.get("abv") ?? "").trim();
  const result = addIngredient({
    name,
    category: String(form.get("category") ?? ""),
    abv: abvRaw === "" ? null : Number(abvRaw),
  });
  if (!result.ok) return { error: result.error };
  revalidatePath("/bar");
  return { added: name.trim() };
}

export async function toggleBottleLow(bottleId: number, low: boolean) {
  setBottleLow(id(bottleId), Boolean(low));
  revalidatePath("/bar");
}

/** The bottle is empty or gone: take it off the shelf (and delete its photo). */
export async function finishedBottle(bottleId: number) {
  const { photo } = finishBottle(id(bottleId));
  await deletePhoto(photo);
  revalidatePath("/bar");
}
