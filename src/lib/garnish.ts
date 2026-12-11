/**
 * Garnish guides: which how-to-cut guide fits a recipe's garnish text.
 * "Orange slice, cherry" gives two guides: Orange Slice and Cherry.
 */
export const GARNISH_KINDS = [
  "twist",
  "wheel",
  "wedge",
  "slice",
  "dried",
  "cherry",
  "mint",
  "beans",
  "pineapple",
  "strawberry",
  "bitters",
  "dust",
  "shell",
] as const;
export type GarnishKind = (typeof GARNISH_KINDS)[number];
export const FRUITS = ["lime", "lemon", "orange", "grapefruit"] as const;
export type Fruit = (typeof FRUITS)[number];

export type GarnishGuide = { kind: GarnishKind; fruit: Fruit; label: string; steps: [string, string, string] };

const cap = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

function fruitOf(text: string, fallback: Fruit): Fruit {
  return FRUITS.find((f) => text.includes(f)) ?? fallback;
}

function kindOf(t: string): { kind: GarnishKind; fruit: Fruit } | null {
  if (/dehydrated|dried/.test(t)) return { kind: "dried", fruit: fruitOf(t, "lime") };
  if (/shell/.test(t)) return { kind: "shell", fruit: fruitOf(t, "lime") };
  if (/twist|peel|zest/.test(t)) return { kind: "twist", fruit: fruitOf(t, "orange") };
  if (/pineapple/.test(t)) return { kind: "pineapple", fruit: "orange" };
  if (/wheel/.test(t)) return { kind: "wheel", fruit: fruitOf(t, "lime") };
  if (/wedge/.test(t)) return { kind: "wedge", fruit: fruitOf(t, "lime") };
  if (/slice|half[- ]?moon/.test(t)) return { kind: "slice", fruit: fruitOf(t, "orange") };
  if (/cherr|grape|cranberr|berries|olive/.test(t)) return { kind: "cherry", fruit: "orange" };
  if (/mint|basil|sprig/.test(t)) return { kind: "mint", fruit: "lime" };
  if (/coffee bean/.test(t)) return { kind: "beans", fruit: "orange" };
  if (/strawberr/.test(t)) return { kind: "strawberry", fruit: "orange" };
  if (/bitters/.test(t)) return { kind: "bitters", fruit: "orange" };
  if (/nutmeg|cinnamon|cocoa|grated/.test(t)) return { kind: "dust", fruit: "orange" };
  return null;
}

function steps(kind: GarnishKind, fruit: Fruit, part: string): [string, string, string] {
  switch (kind) {
    case "twist":
      return [
        `Peel a wide strip of ${fruit} with a Y-peeler, top to bottom. Skin only, not white pith.`,
        "Trim the edges straight with a knife and cut the ends on an angle.",
        "Pinch it skin-side down over the glass to mist the oils, then drop it in.",
      ];
    case "wheel":
      return [
        `Cut both ends off the ${fruit}, just past the peel.`,
        "Slice a wheel from the middle, about ¼ inch thick, nice and even.",
        "Cut a slit from the center to the edge and hook it on the rim.",
      ];
    case "wedge":
      return [
        `Trim the ends, then halve the ${fruit} lengthwise, end to end.`,
        "Cut each half into three or four wedges.",
        "Notch the middle of the flesh and slide it onto the rim.",
      ];
    case "slice":
      return [
        `Cut both ends off the ${fruit}, just past the peel.`,
        "Slice an even wheel, about ¼ inch thick, then cut it in half.",
        "Tuck the half slice into the glass, or hook it on the rim.",
      ];
    case "dried":
      return [
        `Pick a whole dried ${fruit} wheel, with no cracks.`,
        "Lay it flat on the drink, right in the middle.",
        "Serve straight away, so it stays crisp and floats.",
      ];
    case "cherry": {
      const many = /grape|cranberr|berries|olive/.test(part);
      const what = /grape/.test(part) ? "grapes" : /cranberr/.test(part) ? "cranberries" : /olive/.test(part) ? "olives" : /berries/.test(part) ? "berries" : "cherry";
      return [
        many ? `Rinse two or three ${what} and pat them dry.`
        : /brand|luxardo|amarena/.test(part) ? "Lift a cherry from the jar and let the syrup drip off."
        : "Pat a cherry dry so it doesn't bleed into the drink.",
        many ? "Skewer them on a cocktail pick, one after another." : "Skewer it on a cocktail pick, right through the middle.",
        "Drop it in, or rest the pick across the rim.",
      ];
    }
    case "mint":
      return [
        "Pick a full sprig from the top and pull off the lower leaves.",
        "Clap it once between your palms to wake up the oils.",
        "Tuck it in right next to the straw, leaves up.",
      ];
    case "beans":
      return [
        "Let the foam settle for a few seconds.",
        "Lay three coffee beans in a small triangle in the middle.",
        "Three for luck: health, wealth and happiness.",
      ];
    case "pineapple":
      return [
        "Cut a ½-inch round of pineapple, skin on, and slice a wedge from it.",
        "Notch the middle of the flesh with the tip of your knife.",
        "Slide it onto the rim and tuck a leaf or two behind it.",
      ];
    case "strawberry":
      return [
        "Rinse a nice strawberry and leave the green top on.",
        "Cut a slit from the tip about halfway up.",
        "Slide it onto the rim, point down.",
      ];
    case "bitters":
      return [
        "Let the foam settle into a smooth, flat top.",
        "Shake three or four drops of bitters in a row across the foam.",
        "Drag a pick through the drops to turn them into little hearts.",
      ];
    case "dust":
      return [
        /cinnamon/.test(part) ? "Hold a cinnamon stick and a fine grater over the glass." : "Hold a whole nutmeg and a fine grater over the glass.",
        "Grate a light dusting over the top. A few strokes is plenty.",
        "Serve right away, while it smells its best.",
      ];
    case "shell":
      return [
        `Halve a ${fruit} across the middle.`,
        "Squeeze the juice into the drink (or save it for the next one).",
        "Float the empty shell cup-side up on top of the ice.",
      ];
  }
}

/** The guides for a recipe's garnish text, in the order they're written. Unknown garnishes get none. */
export function garnishGuides(text: string | null | undefined): GarnishGuide[] {
  if (!text) return [];
  const out: GarnishGuide[] = [];
  for (const raw of text.toLowerCase().split(/,|\band\b|\bor\b|\+|&/)) {
    const part = raw.trim();
    if (!part) continue;
    const k = kindOf(part);
    if (!k || out.some((g) => g.kind === k.kind && g.fruit === k.fruit)) continue;
    const label = cap(part.replace(/^(a|an|\d+)\s+/, "").replace(/\s+on the rim$/, ""));
    out.push({ ...k, label, steps: steps(k.kind, k.fruit, part) });
  }
  return out;
}
