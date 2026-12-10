import type { INGREDIENT_CATEGORIES, PREP_MEASURES } from "./schema";

type Item = {
  label: string;
  amount: number;
  measure: (typeof PREP_MEASURES)[number];
  gramsPerCup?: number;
  note?: string;
};

export type StarterPrep = {
  slug: string;
  name: string;
  summary: string;
  /** Bar ingredient it makes; created (out of stock) if missing. */
  makes: { name: string; category: (typeof INGREDIENT_CATEGORIES)[number] };
  yieldMl: number;
  keepsDays: number;
  fillsBottle?: boolean;
  method: string[];
  notes?: string;
  source?: string;
  sourceUrl?: string;
  items: Item[];
};

const WATER = (ml: number, note?: string): Item => ({ label: "Water", amount: ml, measure: "ml", note });
// Dissolved sugar adds about 0.63 ml per gram, which is how the yields below are worked out.

export const STARTER_PREPS: StarterPrep[] = [
  {
    slug: "simple-syrup",
    name: "Simple syrup",
    summary: "1 : 1 sugar and water, by weight",
    makes: { name: "Simple syrup", category: "syrup" },
    yieldMl: 326,
    keepsDays: 30,
    method: [
      "Warm the water in a pan or the microwave (no need to boil).",
      "Stir in the sugar until it's fully dissolved and the syrup is clear.",
      "Let it cool, then funnel it into the bottle and refrigerate.",
    ],
    items: [{ label: "White sugar", amount: 200, measure: "g", gramsPerCup: 200 }, WATER(200)],
  },
  {
    slug: "rich-simple-syrup",
    name: "Rich simple syrup",
    summary: "2 : 1 sugar and water, by weight",
    makes: { name: "Rich simple syrup", category: "syrup" },
    yieldMl: 452,
    keepsDays: 90,
    method: [
      "Heat the water until steaming.",
      "Add the sugar and stir over low heat until completely clear (a few minutes).",
      "Cool, bottle and refrigerate. Use about two-thirds as much as simple syrup.",
    ],
    notes: "Sweeter and silkier than simple syrup, and keeps much longer. Steve the Bartender's 6:2:1 Daiquiri uses it.",
    items: [{ label: "White sugar", amount: 400, measure: "g", gramsPerCup: 200 }, WATER(200)],
  },
  {
    slug: "demerara-syrup",
    name: "Demerara syrup",
    summary: "2 : 1 demerara sugar and water",
    makes: { name: "Demerara syrup", category: "syrup" },
    yieldMl: 452,
    keepsDays: 90,
    method: [
      "Heat the water until steaming.",
      "Stir in the demerara sugar over low heat until fully dissolved.",
      "Cool, bottle and refrigerate.",
    ],
    notes: "Rich and toffee-like. Great in Old Fashioneds and tiki drinks.",
    items: [{ label: "Demerara sugar", amount: 400, measure: "g", gramsPerCup: 220 }, WATER(200)],
  },
  {
    slug: "honey-syrup",
    name: "Honey syrup",
    summary: "1 : 1 honey and warm water",
    makes: { name: "Honey syrup", category: "syrup" },
    yieldMl: 475,
    keepsDays: 30,
    method: [
      "Warm the water (hot tap water is fine).",
      "Stir in the honey until smooth.",
      "Cool, bottle and refrigerate.",
    ],
    notes: "For a Bee's Knees or Gold Rush. Raw honey can crystallise: warm the bottle in water to loosen it.",
    items: [{ label: "Honey", amount: 340, measure: "g", gramsPerCup: 340 }, WATER(237)],
  },
  {
    slug: "agave-syrup",
    name: "Agave syrup",
    summary: "1 : 1 agave nectar and water",
    makes: { name: "Agave syrup", category: "syrup" },
    yieldMl: 475,
    keepsDays: 30,
    method: ["Stir the agave nectar into room-temperature water until combined.", "Bottle and refrigerate."],
    notes: "Agave is sweeter than sugar; this thinner syrup measures like simple syrup in a Margarita.",
    items: [{ label: "Agave nectar", amount: 330, measure: "g", gramsPerCup: 330 }, WATER(237)],
  },
  {
    slug: "grenadine",
    name: "Grenadine",
    summary: "Real pomegranate grenadine",
    makes: { name: "Grenadine", category: "syrup" },
    yieldMl: 375,
    keepsDays: 21,
    method: [
      "Warm the pomegranate juice gently (don't boil, it dulls the flavour).",
      "Stir in the sugar until dissolved.",
      "Off the heat, add the orange flower water if using.",
      "Cool, bottle and refrigerate.",
    ],
    notes: "Use 100% pomegranate juice, such as POM Wonderful.",
    items: [
      { label: "Pomegranate juice", amount: 240, measure: "ml" },
      { label: "White sugar", amount: 200, measure: "g", gramsPerCup: 200 },
      { label: "Orange flower water", amount: 2.5, measure: "ml", note: "optional" },
    ],
  },
  {
    slug: "pseudo-lime-juice",
    name: "Super juice (pseudo lime)",
    summary: "Peels and acids: tastes like fresh lime juice",
    makes: { name: "Lime juice", category: "juice" },
    yieldMl: 540,
    keepsDays: 7,
    method: [
      "Peel the limes with a vegetable peeler, keeping as little white pith as you can, and weigh the peel.",
      "Combine the peel, sugar, citric acid, malic acid and salt in a container.",
      "Let it rest for 2 to 6 hours, so the acids and sugar pull the oils out of the peel.",
      "Blend with the water.",
      "Strain through a fine strainer, bottle and refrigerate.",
    ],
    notes: "Use it 1 : 1 wherever a recipe calls for lime juice. Citric and malic acid are sold online or in brewing shops.",
    source: "Brian Tasch's Pseudo Lime, via Steve the Bartender (\"Super Juice is dead. Try THIS instead.\", 7:26)",
    sourceUrl: "https://www.youtube.com/watch?v=NcKgoHUN79c&t=446s",
    items: [
      { label: "Lime peel", amount: 30, measure: "g", note: "about 3 limes" },
      { label: "White sugar", amount: 30, measure: "g", gramsPerCup: 200 },
      { label: "Citric acid", amount: 24, measure: "g" },
      { label: "Malic acid", amount: 12, measure: "g" },
      { label: "Sea salt", amount: 1, measure: "g" },
      WATER(500),
    ],
  },
  {
    slug: "pseudo-lemon-juice",
    name: "Super juice (pseudo lemon)",
    summary: "Peels and acids: tastes like fresh lemon juice",
    makes: { name: "Lemon juice", category: "juice" },
    yieldMl: 540,
    keepsDays: 7,
    method: [
      "Peel the lemons with a vegetable peeler, keeping as little white pith as you can, and weigh the peel.",
      "Combine the peel, sugar, citric acid, malic acid and salt in a container.",
      "Let it rest for 2 to 6 hours.",
      "Blend with the water.",
      "Strain through a fine strainer, bottle and refrigerate.",
    ],
    notes: "Use it 1 : 1 wherever a recipe calls for lemon juice.",
    source: "Brian Tasch's Pseudo Lemon, via Steve the Bartender (same video, 9:53)",
    sourceUrl: "https://www.youtube.com/watch?v=NcKgoHUN79c&t=593s",
    items: [
      { label: "Lemon peel", amount: 30, measure: "g", note: "about 2 lemons" },
      { label: "White sugar", amount: 30, measure: "g", gramsPerCup: 200 },
      { label: "Citric acid", amount: 27, measure: "g" },
      { label: "Malic acid", amount: 3, measure: "g" },
      { label: "Sea salt", amount: 1, measure: "g" },
      WATER(500),
    ],
  },
  {
    slug: "saline-solution",
    name: "Saline solution",
    summary: "20% salt solution, for a few drops per drink",
    makes: { name: "Saline solution", category: "other" },
    yieldMl: 107,
    keepsDays: 30,
    fillsBottle: false,
    method: ["Stir the salt into the water until completely dissolved.", "Pour into a dropper bottle and refrigerate."],
    notes:
      "Salt is 20% of the water's weight. A drop or two brings out sweetness, softens bitterness and makes citrus pop.",
    source: "BAD BIRDY (\"Saline Solution\" Short)",
    sourceUrl: "https://youtube.com/shorts/-nOZI3zHOLs",
    items: [WATER(100), { label: "Maldon sea salt", amount: 20, measure: "g" }],
  },
];
