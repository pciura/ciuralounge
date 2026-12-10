"use server";

import { revalidatePath } from "next/cache";
import { setGlassOwned, setInStock, setLow } from "@/server/bar";

const id = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new Error("Bad id");
  return n;
};

/** Bought it: in stock (and not low any more). */
export async function gotIt(ingredientId: number) {
  setInStock(id(ingredientId), true);
  setLow(id(ingredientId), false);
  revalidatePath("/", "layout");
}

export async function gotGlass(glassId: number) {
  setGlassOwned(id(glassId), true);
  revalidatePath("/", "layout");
}
