/** Kitchen measures for batch recipes: grams and millilitres, shown with US cups and spoons. */

export const ML_PER_CUP = 236.6;
const ML_PER_TBSP = 14.79;
const ML_PER_TSP = 4.93;

const FRACTIONS: [number, string][] = [
  [0, ""],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
  [1, ""],
];

/** Nearest kitchen fraction: 1.52 → "1½". Returns null when it would round to zero. */
export function fraction(n: number): string | null {
  let whole = Math.floor(n);
  const rest = n - whole;
  let best = FRACTIONS[0]!;
  for (const f of FRACTIONS) if (Math.abs(rest - f[0]) < Math.abs(rest - best[0])) best = f;
  if (best[0] === 1) {
    whole += 1;
    best = FRACTIONS[0]!;
  }
  if (whole === 0 && !best[1]) return null;
  return `${whole > 0 ? whole : ""}${best[1]}`;
}

/** A volume in cups, tablespoons or teaspoons, whichever reads best: 365 → "1½ cups". */
export function kitchenVolume(ml: number): string {
  const cups = ml / ML_PER_CUP;
  if (cups >= 0.23) {
    const f = fraction(cups)!;
    return `${f} ${cups > 1.12 ? "cups" : "cup"}`;
  }
  const tbsp = ml / ML_PER_TBSP;
  if (tbsp >= 0.9) return `${fraction(tbsp)} tbsp`;
  const tsp = fraction(ml / ML_PER_TSP);
  return tsp ? `${tsp} tsp` : "a pinch";
}

/** Grams with sensible precision: 1.18 → "1.2 g", 35.4 → "35 g", 365.2 → "365 g". */
export function grams(g: number): string {
  return `${g < 10 ? Math.round(g * 10) / 10 : Math.round(g)} g`;
}

export function millilitres(ml: number): string {
  return `${ml < 10 ? Math.round(ml * 10) / 10 : Math.round(ml)} ml`;
}

/** Bottle sizes to choose from (ml), with how we say them. */
export const BOTTLE_SIZES: [number, string][] = [
  [118, "½ cup"],
  [237, "1 cup"],
  [355, "1½ cups"],
  [473, "2 cups"],
  [591, "2½ cups"],
  [710, "3 cups"],
  [946, "4 cups"],
  [500, "500 ml"],
  [750, "750 ml"],
  [1000, "1 litre"],
];

export function bottleLabel(ml: number): string {
  return BOTTLE_SIZES.find(([v]) => v === ml)?.[1] ?? `${Math.round(ml)} ml`;
}
