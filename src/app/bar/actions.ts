"use server";

import { revalidatePath } from "next/cache";
import { addIngredient, setGlassOwned, setInStock, setLow } from "@/server/bar";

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
