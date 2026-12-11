import type { SourceType } from "../../lib/source";
import type { ICE, INGREDIENT_CATEGORIES, METHODS, RIMS, UNITS } from "./schema";

type Unit = (typeof UNITS)[number];

export type StarterItem = {
  /** Must match a bar ingredient's name (created, out of stock, if missing). */
  name: string;
  amount: number | null;
  unit: Unit;
  optional?: boolean;
  note?: string;
  /** Bar category for an ingredient we have to create (default "other"). */
  category?: (typeof INGREDIENT_CATEGORIES)[number];
  /** ABV for an ingredient we have to create (default 0). */
  abv?: number;
};

export type StarterRecipe = {
  name: string;
  /** Must match a glass name. */
  glass: string;
  method: (typeof METHODS)[number];
  ice: (typeof ICE)[number];
  rim: (typeof RIMS)[number];
  rimNote?: string;
  garnish: string;
  family: string;
  tags: string;
  /** Taste keys from src/lib/tastes.ts. */
  tastes: string;
  about: string;
  steps: string[];
  items: StarterItem[];
  notes?: string;
  sourceType?: SourceType;
  source?: string;
  sourceUrl?: string;
};

/** The 15 starter classics from the v1 plan. Amounts in oz unless the unit says otherwise. */
export const STARTER_RECIPES: StarterRecipe[] = [
  {
    name: "Negroni",
    tastes: "bitter,boozy",
    glass: "Rocks",
    method: "stirred",
    ice: "large cube",
    rim: "none",
    garnish: "Orange peel",
    family: "Spirit-forward",
    tags: "bitter, aperitivo",
    about:
      "Florence, around 1919. The usual story is that Count Camillo Negroni asked for gin instead of soda in his Americano; historians debate the details. A staple of Italian aperitivo and a bartender favorite worldwide.",
    steps: [
      "Add everything to a mixing glass with ice.",
      "Stir about 20 seconds, until well chilled.",
      "Strain over a large cube and express the orange peel over the top.",
    ],
    items: [
      { name: "Gin", amount: 1, unit: "oz" },
      { name: "Campari", amount: 1, unit: "oz" },
      { name: "Sweet Vermouth", amount: 1, unit: "oz" },
    ],
  },
  {
    name: "Margarita",
    tastes: "sour,sweet",
    glass: "Rocks",
    method: "shaken",
    ice: "cubes",
    rim: "salt",
    rimNote: "half rim",
    garnish: "Lime wheel",
    family: "Sour",
    tags: "tequila, citrus",
    about:
      "Mexico, 1930s to 1940s. Several bartenders and a socialite claim it, so the origin is disputed. Likely a tequila take on the older Daisy (margarita is Spanish for daisy). One of the most popular cocktails in the US.",
    steps: [
      "Salt half the rim of the glass and fill it with fresh ice.",
      "Shake everything hard with ice for about 12 seconds.",
      "Strain into the glass and add the lime wheel.",
    ],
    items: [
      { name: "Blanco Tequila", amount: 2, unit: "oz" },
      { name: "Lime Juice", amount: 1, unit: "oz" },
      { name: "Cointreau", amount: 0.75, unit: "oz" },
      { name: "Agave Syrup", amount: 0.25, unit: "oz" },
    ],
  },
  {
    name: "Paloma",
    tastes: "sour,fruity,bubbly",
    glass: "Highball",
    method: "built",
    ice: "cubes",
    rim: "salt",
    rimNote: "optional",
    garnish: "Grapefruit wedge",
    family: "Highball",
    tags: "tequila, refreshing",
    about:
      "Mexico, probably mid-20th century, around the time grapefruit soda became common there. Often credited to a bar in the town of Tequila, but no one knows for sure. Mexico's everyday tequila highball.",
    steps: [
      "Salt the rim if you like, then fill the glass with ice.",
      "Add the tequila, lime juice and a pinch of salt.",
      "Top with grapefruit soda, stir gently once and add the wedge.",
    ],
    items: [
      { name: "Blanco Tequila", amount: 2, unit: "oz" },
      { name: "Lime Juice", amount: 0.5, unit: "oz" },
      { name: "Salt", amount: 1, unit: "pinch" },
      { name: "Grapefruit Soda", amount: 4, unit: "top" },
    ],
  },
  {
    name: "Lemon Drop",
    tastes: "sweet,sour",
    glass: "Coupe",
    method: "shaken",
    ice: "none",
    rim: "sugar",
    garnish: "Lemon twist",
    family: "Sour",
    tags: "vodka, citrus, sweet",
    about:
      "San Francisco, 1970s, at Henry Africa's, one of the first \"fern bars\". A sweet-tart American bar classic that became a staple of the 1990s.",
    steps: [
      "Sugar the rim of a chilled coupe.",
      "Shake everything hard with ice for about 12 seconds.",
      "Strain into the glass and add the lemon twist.",
    ],
    items: [
      { name: "Vodka", amount: 2, unit: "oz" },
      { name: "Triple Sec", amount: 0.75, unit: "oz" },
      { name: "Lemon Juice", amount: 0.75, unit: "oz" },
      { name: "Simple Syrup", amount: 0.5, unit: "oz" },
    ],
  },
  {
    name: "Old Fashioned",
    tastes: "boozy,sweet",
    glass: "Rocks",
    method: "stirred",
    ice: "large cube",
    rim: "none",
    garnish: "Orange peel, cherry",
    family: "Spirit-forward",
    tags: "whiskey, classic",
    about:
      "Grew out of the original 1800s \"cocktail\": spirit, sugar, water and bitters. By the 1880s drinkers asked for whiskey cocktails \"the old-fashioned way\". Louisville claims it, but that's disputed. Hugely popular across the US.",
    steps: [
      "Add everything to a mixing glass with ice.",
      "Stir about 20 seconds, until well chilled.",
      "Strain over a large cube, express the orange peel and add the cherry.",
    ],
    items: [
      { name: "Bourbon", amount: 2, unit: "oz", note: "or rye" },
      { name: "Demerara Syrup", amount: 0.25, unit: "oz" },
      { name: "Angostura Bitters", amount: 2, unit: "dash" },
    ],
  },
  {
    name: "Manhattan",
    tastes: "boozy,sweet",
    glass: "Nick & Nora",
    method: "stirred",
    ice: "none",
    rim: "none",
    garnish: "Brandied cherry",
    family: "Spirit-forward",
    tags: "whiskey, classic",
    about:
      "New York City, 1870s to 1880s. The famous Manhattan Club party story doesn't hold up, so the true inventor is unknown. America's classic whiskey cocktail.",
    steps: [
      "Add everything to a mixing glass with ice.",
      "Stir about 20 seconds, until well chilled.",
      "Strain into a chilled glass and add the cherry.",
    ],
    items: [
      { name: "Rye Whiskey", amount: 2, unit: "oz" },
      { name: "Sweet Vermouth", amount: 1, unit: "oz" },
      { name: "Angostura Bitters", amount: 2, unit: "dash" },
    ],
  },
  {
    name: "Daiquiri",
    tastes: "sour,sweet",
    glass: "Coupe",
    method: "shaken",
    ice: "none",
    rim: "none",
    garnish: "Lime wheel",
    family: "Sour",
    tags: "rum, citrus",
    about:
      "Cuba, around 1900, named after the beach and mining town of Daiquirí near Santiago. Made famous in Havana at El Floridita, a Hemingway haunt. Cuba's signature sour.",
    steps: [
      "Shake everything hard with ice for about 12 seconds.",
      "Strain into a chilled coupe.",
      "Add the lime wheel.",
    ],
    items: [
      { name: "White Rum", amount: 2, unit: "oz" },
      { name: "Lime Juice", amount: 1, unit: "oz" },
      { name: "Simple Syrup", amount: 0.75, unit: "oz" },
    ],
  },
  {
    name: "Whiskey Sour",
    tastes: "sour,creamy",
    glass: "Rocks",
    method: "shaken",
    ice: "cubes",
    rim: "none",
    garnish: "Bitters drops, cherry",
    family: "Sour",
    tags: "whiskey, citrus",
    about:
      "First printed in Jerry Thomas's bar guide in 1862, descended from sailors' citrus-and-spirit punches. Popular everywhere; South America has its own famous cousin, the Pisco Sour.",
    steps: [
      "With egg white: shake everything without ice first for 10 seconds.",
      "Add ice and shake hard again for about 12 seconds.",
      "Strain over fresh ice, then add a few drops of bitters and the cherry.",
    ],
    items: [
      { name: "Bourbon", amount: 2, unit: "oz" },
      { name: "Lemon Juice", amount: 0.75, unit: "oz" },
      { name: "Simple Syrup", amount: 0.75, unit: "oz" },
      { name: "Egg White", amount: 0.5, unit: "oz", optional: true },
    ],
  },
  {
    name: "Moscow Mule",
    tastes: "bubbly,sour",
    glass: "Copper Mug",
    method: "built",
    ice: "crushed",
    rim: "none",
    garnish: "Lime wedge",
    family: "Highball",
    tags: "vodka, ginger, refreshing",
    about:
      "Los Angeles, 1941, at the Cock 'n' Bull, created to sell vodka and ginger beer to Americans. The copper mug was part of the marketing. Russian only in name.",
    steps: [
      "Fill the mug with crushed ice.",
      "Add the vodka and lime juice, then the ginger beer.",
      "Stir gently once and add the lime wedge.",
    ],
    items: [
      { name: "Vodka", amount: 2, unit: "oz" },
      { name: "Lime Juice", amount: 0.5, unit: "oz" },
      { name: "Ginger Beer", amount: 4, unit: "oz" },
    ],
  },
  {
    name: "Mojito",
    tastes: "herbal,sour,bubbly",
    glass: "Highball",
    method: "muddled",
    ice: "crushed",
    rim: "none",
    garnish: "Mint sprig",
    family: "Highball",
    tags: "rum, mint, refreshing",
    about:
      "Havana, Cuba. Rooted in older rum, lime and mint drinks, possibly going back centuries; the modern version became famous at La Bodeguita del Medio. Cuba's most famous export after the Daiquiri.",
    steps: [
      "Gently press the mint with the syrup and lime juice in the glass.",
      "Add the rum and fill with crushed ice, then stir to mix.",
      "Top with soda water and add the mint sprig.",
    ],
    items: [
      { name: "White Rum", amount: 2, unit: "oz" },
      { name: "Lime Juice", amount: 0.75, unit: "oz" },
      { name: "Simple Syrup", amount: 0.75, unit: "oz" },
      { name: "Fresh Mint", amount: 8, unit: "each", note: "leaves" },
      { name: "Soda Water", amount: 2, unit: "top" },
    ],
  },
  {
    name: "Cosmopolitan",
    tastes: "fruity,sour",
    glass: "Martini",
    method: "shaken",
    ice: "none",
    rim: "none",
    garnish: "Orange twist",
    family: "Sour",
    tags: "vodka, citrus, fruity",
    about:
      "1980s United States. Bartenders in Miami and New York both claim it, so it's disputed. Sex and the City made it a 1990s icon.",
    steps: [
      "Shake everything hard with ice for about 12 seconds.",
      "Strain into a chilled glass.",
      "Express the orange twist over the top.",
    ],
    items: [
      { name: "Citrus Vodka", amount: 1.5, unit: "oz" },
      { name: "Cointreau", amount: 0.75, unit: "oz" },
      { name: "Lime Juice", amount: 0.5, unit: "oz" },
      { name: "Cranberry Juice", amount: 0.75, unit: "oz" },
    ],
  },
  {
    name: "Aperol Spritz",
    tastes: "bubbly,bitter,fruity",
    glass: "Wine",
    method: "built",
    ice: "cubes",
    rim: "none",
    garnish: "Orange slice",
    family: "Spritz",
    tags: "bubbly, aperitivo, light",
    about:
      "Northern Italy. The spritz began with 19th-century Austrian soldiers adding water to Veneto wine; Aperol arrived in Padua in 1919. Venice's signature drink, now a summer favorite around the world.",
    steps: [
      "Fill the glass with ice.",
      "Add the prosecco, then the Aperol, then the soda.",
      "Stir gently once and add the orange slice.",
    ],
    items: [
      { name: "Prosecco", amount: 3, unit: "oz" },
      { name: "Aperol", amount: 2, unit: "oz" },
      { name: "Soda Water", amount: 1, unit: "oz" },
    ],
  },
  {
    name: "Espresso Martini",
    tastes: "creamy,sweet",
    glass: "Coupe",
    method: "shaken",
    ice: "none",
    rim: "none",
    garnish: "3 coffee beans",
    family: "After dinner",
    tags: "vodka, coffee",
    about:
      "London, late 1980s, by bartender Dick Bradsell, reportedly for a guest who wanted a drink that would wake her up. Back in a big way since the 2020s.",
    steps: [
      "Pull a fresh espresso and let it cool a minute.",
      "Shake everything very hard with ice, for a good foam.",
      "Strain into a chilled coupe and float three coffee beans.",
    ],
    items: [
      { name: "Vodka", amount: 2, unit: "oz" },
      { name: "Espresso", amount: 1, unit: "oz" },
      { name: "Coffee Liqueur", amount: 0.5, unit: "oz" },
      { name: "Simple Syrup", amount: 0.25, unit: "oz" },
    ],
  },
  {
    name: "French 75",
    tastes: "bubbly,sour",
    glass: "Flute",
    method: "shaken",
    ice: "none",
    rim: "none",
    garnish: "Lemon twist",
    family: "Sparkling",
    tags: "gin, bubbly, celebration",
    about:
      "World War I era Paris, named after France's 75 mm field gun for its kick. Recipes were printed in the 1920s. A Champagne classic for celebrations.",
    steps: [
      "Shake the gin, lemon and syrup with ice.",
      "Strain into a chilled flute.",
      "Top slowly with Champagne and add the lemon twist.",
    ],
    items: [
      { name: "Gin", amount: 1, unit: "oz" },
      { name: "Lemon Juice", amount: 0.5, unit: "oz" },
      { name: "Simple Syrup", amount: 0.5, unit: "oz" },
      { name: "Champagne", amount: 2, unit: "top" },
    ],
  },
  {
    name: "Mai Tai",
    tastes: "fruity,sweet,boozy",
    glass: "Rocks",
    method: "shaken",
    ice: "crushed",
    rim: "none",
    garnish: "Mint sprig, spent lime shell",
    family: "Tiki",
    tags: "rum, tropical",
    about:
      "California, 1940s. Trader Vic says he created it in Oakland in 1944; Donn Beach claimed an earlier version, so it's disputed. Mai tai means \"good\" in Tahitian. The star of Hawaiian and tiki bars.",
    steps: [
      "Shake everything with ice for about 10 seconds.",
      "Pour into the glass and pack with crushed ice.",
      "Add the mint sprig and a spent lime shell.",
    ],
    items: [
      { name: "Aged Rum", amount: 2, unit: "oz" },
      { name: "Lime Juice", amount: 0.75, unit: "oz" },
      { name: "Orange Curaçao", amount: 0.5, unit: "oz" },
      { name: "Orgeat", amount: 0.5, unit: "oz" },
    ],
  },
];
