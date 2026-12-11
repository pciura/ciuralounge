/** Bar measures and drink strength, shared by the recipe card and "Make it". */
import { fraction } from "./measure";

export type Unit = "oz" | "ml" | "dash" | "barspoon" | "drop" | "each" | "top" | "rinse" | "pinch";
export type Units = "oz" | "ml";
export type Method = "shaken" | "stirred" | "built" | "blended" | "muddled";

export const ML_PER_OZ = 29.57;
/** What bartenders use when converting a spec: 1 oz is 30 ml. */
const BAR_ML_PER_OZ = 30;

const plural = (n: number, one: string, many: string) => (n > 1.01 ? many : one);

/** Bar ml, rounded the way a jigger reads: 22.5, 15, 7.5 under 30 ml, then whole 5s. */
function barMl(oz: number): string {
  const ml = oz * BAR_ML_PER_OZ;
  const r = ml < 30 ? Math.round(ml / 2.5) * 2.5 : Math.round(ml / 5) * 5;
  return `${Math.max(r, 2.5)} ml`;
}

function ozText(oz: number): string {
  return `${fraction(oz) ?? "⅛"} oz`;
}

/**
 * How one line of a recipe reads, scaled to `servings`:
 * `amount` is the big part ("1½ oz", "2 dashes", "Top"), `detail` a small hint ("about 4 oz").
 */
export function formatMeasure(
  amount: number | null,
  unit: Unit,
  servings: number,
  units: Units,
): { amount: string; detail: string | null } {
  if (amount == null) {
    if (unit === "top") return { amount: "Top", detail: null };
    if (unit === "rinse") return { amount: "Rinse", detail: null };
    return { amount: "To taste", detail: null };
  }
  const n = amount * servings;
  const count = (one: string, many: string) => `${fraction(n) ?? n} ${plural(n, one, many)}`;
  switch (unit) {
    case "oz":
      return { amount: units === "ml" ? barMl(n) : ozText(n), detail: null };
    case "ml":
      return { amount: units === "ml" ? `${Math.round(n)} ml` : ozText(n / BAR_ML_PER_OZ), detail: null };
    case "top":
      return { amount: "Top", detail: `about ${units === "ml" ? barMl(n) : ozText(n)}` };
    case "dash":
      return { amount: count("dash", "dashes"), detail: null };
    case "barspoon":
      return { amount: count("barspoon", "barspoons"), detail: null };
    case "drop":
      return { amount: count("drop", "drops"), detail: null };
    case "pinch":
      return { amount: count("pinch", "pinches"), detail: null };
    case "rinse":
      return { amount: "Rinse", detail: null };
    case "each":
      return { amount: `${fraction(n) ?? n}`, detail: null };
  }
}

/** Liquid volume of one line in ml, for working out strength. Solids and pinches count as nothing. */
export function lineVolumeMl(amount: number | null, unit: Unit): number {
  if (amount == null) return 0;
  switch (unit) {
    case "oz":
    case "top":
      return amount * ML_PER_OZ;
    case "ml":
      return amount;
    case "dash":
      return amount * 0.9;
    case "barspoon":
      return amount * 5;
    case "drop":
      return amount * 0.05;
    default:
      return 0;
  }
}

/** Melted ice added while mixing, as a share of the drink (typical bar figures). */
const DILUTION: Record<Method, number> = {
  shaken: 0.25,
  stirred: 0.22,
  built: 0.1,
  muddled: 0.15,
  blended: 0.5,
};

/** A US standard drink is 14 g of alcohol. */
const ML_ETHANOL_PER_STANDARD_DRINK = 14 / 0.789;

export type StrengthLabel = "Light" | "Medium" | "Strong" | "Mocktail";
export type Strength = { abv: number; standardDrinks: number; label: StrengthLabel };

/** Kinds of ingredient that always mean alcohol, whatever ABV was typed in. */
const ALCOHOLIC = new Set(["spirit", "liqueur", "wine", "bitters"]);

/**
 * Alcohol-free: no line has any alcohol, optional lines and garnishes included
 * (so a few dashes of bitters, even optional, keep it out of the kids' list).
 */
export function isMocktail(lines: { abv: number; category?: string }[]): boolean {
  return lines.length > 0 && lines.every((l) => l.abv <= 0 && !ALCOHOLIC.has(l.category ?? ""));
}

/**
 * Strength of one drink as served: alcohol from each ingredient's ABV and amount,
 * spread over the drink plus the water from mixing. Optional lines are left out.
 */
export function drinkStrength(
  lines: { amount: number | null; unit: Unit; abv: number; optional?: boolean; category?: string }[],
  method: Method,
): Strength {
  if (isMocktail(lines)) return { abv: 0, standardDrinks: 0, label: "Mocktail" };
  let volume = 0;
  let alcohol = 0;
  for (const l of lines) {
    if (l.optional) continue;
    const ml = lineVolumeMl(l.amount, l.unit);
    volume += ml;
    alcohol += (ml * l.abv) / 100;
  }
  const served = volume * (1 + DILUTION[method]);
  const abv = served > 0 ? (alcohol / served) * 100 : 0;
  const label: StrengthLabel = abv >= 20 ? "Strong" : abv >= 12 ? "Medium" : "Light";
  return { abv, standardDrinks: alcohol / ML_ETHANOL_PER_STANDARD_DRINK, label };
}

/** "about 1½ standard drinks" style text. */
export function standardDrinksText(n: number): string {
  const f = fraction(n) ?? "½";
  return `${f} standard ${n > 1.12 ? "drinks" : "drink"}`;
}

export const METHOD_LABEL: Record<Method, string> = {
  shaken: "Shaken",
  stirred: "Stirred",
  built: "Built",
  blended: "Blended",
  muddled: "Muddled",
};

export const ICE_LABEL: Record<string, string> = {
  none: "Up",
  cubes: "Cubes",
  crushed: "Crushed",
  "large cube": "Large Cube",
  sphere: "Sphere",
};

export const ICE_ICON: Record<string, "up" | "cubes" | "crushed" | "bigcube" | "sphere"> = {
  none: "up",
  cubes: "cubes",
  crushed: "crushed",
  "large cube": "bigcube",
  sphere: "sphere",
};

export function rimText(rim: string, note: string | null): string {
  if (rim === "none") return "No rim";
  const base = rim === "other" ? "Rim" : `${rim[0]!.toUpperCase()}${rim.slice(1)}`;
  return note ? `${base}, ${note}` : base;
}

const VULGAR: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };

/**
 * Reads an amount the way people type it: "1½", "1 1/2", "1.5", "3/4", "¾", "8".
 * Empty means no amount (fine for "top" or "rinse"). Returns undefined when it can't be read.
 */
export function parseAmount(text: string): number | null | undefined {
  const t = text.trim().replace(",", ".").replace(/\s+/g, " ");
  if (!t) return null;
  let n: number | undefined;
  let m: RegExpExecArray | null;
  if ((m = /^\d+(?:\.\d+)?$/.exec(t))) n = Number(t);
  else if ((m = /^(\d+)? ?([¼½¾⅓⅔⅛])$/.exec(t))) n = Number(m[1] ?? 0) + VULGAR[m[2]!]!;
  else if ((m = /^(?:(\d+) )?(\d+) ?\/ ?(\d+)$/.exec(t)) && Number(m[3]) > 0) n = Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]);
  return n !== undefined && n > 0 && n <= 1000 ? n : undefined;
}

/** An amount as it goes back in the edit box: 1.5 → "1½", 8 → "8". */
export function amountInput(n: number | null): string {
  if (n == null) return "";
  const f = fraction(n);
  return f && Math.abs(VULGAR_VALUE(f) - n) < 0.001 ? f : String(n);
}

function VULGAR_VALUE(f: string): number {
  const last = f.slice(-1);
  return last in VULGAR ? Number(f.slice(0, -1) || 0) + VULGAR[last]! : Number(f);
}

/**
 * Whether Make It should suggest a few drops of saline: sours, citrus-forward and tiki drinks,
 * unless the glass already has a salt rim or the recipe already uses saline.
 */
export function salineHelps(r: {
  rim: string;
  rimNote: string | null;
  family: string | null;
  tastes: readonly string[];
  lines: readonly { name: string }[];
}): boolean {
  if (r.rim === "salt" || /salt|taj[ií]n/i.test(r.rimNote ?? "")) return false;
  if (r.lines.some((l) => /saline|salt/i.test(l.name))) return false;
  const citrus = r.lines.some((l) => /\b(lime|lemon|grapefruit|yuzu)\b.*\bjuice\b|super juice/i.test(l.name));
  return citrus || r.tastes.includes("sour") || /\b(sour|tiki)\b/i.test(r.family ?? "");
}
