import { grams, kitchenVolume, millilitres } from "./measure";

export type ScalableItem = {
  label: string;
  amount: number;
  measure: "g" | "ml" | "each";
  gramsPerCup: number | null;
};

/** One line of a scaled batch: the precise amount, plus a kitchen measure where it helps. */
export function scaleItem(item: ScalableItem, factor: number): { amount: string; kitchen: string | null } {
  const n = item.amount * factor;
  if (item.measure === "each") {
    const r = Math.round(n * 2) / 2;
    return { amount: r % 1 ? `${Math.floor(r) || ""}½` : String(r), kitchen: null };
  }
  if (item.measure === "ml") return { amount: millilitres(n), kitchen: n >= 10 ? kitchenVolume(n) : null };
  // Weighed: show cups only for things you'd scoop (sugar, honey), not acids or salt.
  const kitchen = item.gramsPerCup ? kitchenVolume((n / item.gramsPerCup) * 236.6) : null;
  return { amount: grams(n), kitchen };
}

/** Day count between two YYYY-MM-DD dates. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** "Dec 9" */
export function shortDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
