/** Taste notes for drinks, each with its own muted jewel color for dots and chips. */
export const TASTES = [
  { key: "sweet", label: "Sweet", color: "#E3B866" },
  { key: "sour", label: "Sour", color: "#A9C76A" },
  { key: "bitter", label: "Bitter", color: "#C9544F" },
  { key: "fruity", label: "Fruity", color: "#DB8AA0" },
  { key: "herbal", label: "Herbal", color: "#6FA889" },
  { key: "boozy", label: "Boozy", color: "#C7823F" },
  { key: "bubbly", label: "Bubbly", color: "#9EC3D6" },
  { key: "creamy", label: "Creamy", color: "#E8DCC8" },
] as const;

export type TasteKey = (typeof TASTES)[number]["key"];
const KEYS = new Set<string>(TASTES.map((t) => t.key));

/** "sour, fruity" → ["sour", "fruity"], in the fixed order above, unknown words dropped. */
export function parseTastes(text: string | null | undefined): TasteKey[] {
  const set = new Set((text ?? "").split(",").map((s) => s.trim().toLowerCase()));
  return TASTES.filter((t) => set.has(t.key) && KEYS.has(t.key)).map((t) => t.key);
}

export const tasteInfo = (key: TasteKey) => TASTES.find((t) => t.key === key)!;
