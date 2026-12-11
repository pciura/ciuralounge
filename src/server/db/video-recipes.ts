import type { StarterPrep } from "./prep-data";
import type { StarterRecipe } from "./recipe-data";

/**
 * Paul's picks from Anders Erickson and Steve the Bartender (2026-12-11, "Add all 11").
 * Added once on start (remembered in settings); names we already have are skipped.
 * Specs follow each creator's video where we could check it, otherwise the standard spec.
 */
const yt = (id: string) => `https://youtu.be/${id}`;
const ANDERS = "Anders Erickson";
const STEVE = "Steve the Bartender";

export const VIDEO_RECIPES: StarterRecipe[] = [
  {
    name: "Right Hand",
    sourceType: "video",
    source: ANDERS,
    sourceUrl: yt("B05ffMXcqcU"),
    tastes: "bitter,boozy",
    glass: "Coupe",
    method: "stirred",
    ice: "none",
    rim: "none",
    garnish: "Orange twist",
    family: "Spirit-forward",
    tags: "rum, bitter, winter",
    about:
      "New York, 2007. Michael McIlroy created it at Milk & Honey as a rum answer to the Boulevardier, and its sister drink, the Left Hand, uses bourbon. A modern classic for Negroni fans.",
    notes:
      "Use a rich aged rum: yours is a Puerto Rican, which works well. Chocolate bitters are the secret; two dashes of Angostura will do. Stir it well, since it's all spirit.",
    steps: [
      "Add everything to a mixing glass with ice.",
      "Stir about 20 seconds, until very cold.",
      "Strain into a chilled coupe and express the orange twist over the top.",
    ],
    items: [
      { name: "Aged Rum", amount: 1.5, unit: "oz", category: "spirit", abv: 40 },
      { name: "Sweet Vermouth", amount: 0.75, unit: "oz", category: "wine", abv: 16 },
      { name: "Campari", amount: 0.75, unit: "oz", category: "liqueur", abv: 24 },
      { name: "Chocolate Bitters", amount: 2, unit: "dash", category: "bitters", abv: 45, note: "or Angostura" },
    ],
  },
  {
    name: "Caipirinha",
    sourceType: "video",
    source: ANDERS,
    sourceUrl: yt("i1UHUyWerhg"),
    tastes: "sour,sweet",
    glass: "Rocks",
    method: "muddled",
    ice: "crushed",
    rim: "none",
    garnish: "Lime wedge",
    family: "Sour",
    tags: "cachaça, citrus, summer",
    about:
      "Brazil, early 1900s. Its roots are in the São Paulo countryside, where a lime, garlic and honey remedy is said to have lost the garlic and gained sugar and cachaça. Brazil's national cocktail.",
    notes:
      "Muddle firmly but briefly: you want the juice and the oil from the peel, not the bitter pith. Cut out the white core of the lime first. Granulated sugar helps scrape out the oils; ¾ oz simple syrup works in a pinch.",
    steps: [
      "Cut half a lime into four wedges and drop them into the glass with the sugar.",
      "Muddle until the sugar dissolves into the juice.",
      "Add the cachaça, fill with crushed ice and stir from the bottom.",
    ],
    items: [
      { name: "Limes", amount: 0.5, unit: "each", category: "garnish", note: "cut into 4 wedges" },
      { name: "Sugar", amount: 2, unit: "barspoon", category: "garnish", note: "or ¾ oz simple syrup" },
      { name: "Cachaça", amount: 2, unit: "oz", category: "spirit", abv: 40 },
    ],
  },
  {
    name: "Queen's Park Swizzle",
    sourceType: "video",
    source: ANDERS,
    sourceUrl: yt("ox1-C1owN80"),
    tastes: "sour,herbal,sweet",
    glass: "Collins",
    method: "built",
    ice: "crushed",
    rim: "none",
    garnish: "Mint sprig",
    family: "Tiki",
    tags: "rum, mint, refreshing",
    about:
      "Trinidad, 1920s, at the Queen's Park Hotel in Port of Spain. Trader Vic called it \"the most delightful form of anaesthesia given out today.\" A swizzle stick spun between your palms chills it fast.",
    notes:
      "A Demerara rum such as El Dorado is classic; your aged rum is fine. Press the mint, don't shred it. Be generous with the Angostura on top: it makes the three-layer look and the aroma.",
    steps: [
      "Gently press the mint leaves with the syrup in the bottom of the glass.",
      "Add the rum and lime, fill with crushed ice and swizzle (or stir) until frosty.",
      "Top with more crushed ice and dash the Angostura over the top.",
    ],
    items: [
      { name: "Fresh Mint", amount: 8, unit: "each", category: "garnish", note: "leaves" },
      { name: "Demerara Syrup", amount: 0.75, unit: "oz", category: "syrup" },
      { name: "Aged Rum", amount: 2, unit: "oz", category: "spirit", abv: 40, note: "Demerara rum is classic" },
      { name: "Lime Juice", amount: 1, unit: "oz", category: "juice" },
      { name: "Angostura Bitters", amount: 4, unit: "dash", category: "bitters", abv: 44.7, note: "on top" },
    ],
  },
  {
    name: "Oaxaca Old Fashioned",
    sourceType: "video",
    source: ANDERS,
    sourceUrl: yt("LkXW1diKOvs"),
    tastes: "boozy,sweet",
    glass: "Rocks",
    method: "stirred",
    ice: "large cube",
    rim: "none",
    garnish: "Orange twist",
    family: "Spirit-forward",
    tags: "tequila, mezcal, smoky",
    about:
      "New York, 2007. Phil Ward made it at Death & Co, splitting the base between reposado tequila and a little mezcal. It helped spark America's mezcal boom.",
    notes:
      "Your Milagro Reposado and 400 Conejos are a great pair. The original flames the orange peel over the top. Agave syrup is in your house syrups; make a batch first.",
    steps: [
      "Add everything to a mixing glass with ice.",
      "Stir about 20 seconds.",
      "Strain over a large cube and express the orange twist over the top.",
    ],
    items: [
      { name: "Reposado Tequila", amount: 1.5, unit: "oz", category: "spirit", abv: 40 },
      { name: "Mezcal", amount: 0.5, unit: "oz", category: "spirit", abv: 40 },
      { name: "Agave Syrup", amount: 0.25, unit: "oz", category: "syrup" },
      { name: "Angostura Bitters", amount: 2, unit: "dash", category: "bitters", abv: 44.7 },
    ],
  },
  {
    name: "El Presidente",
    sourceType: "video",
    source: ANDERS,
    sourceUrl: yt("1AZGE2FUAO4"),
    tastes: "boozy,fruity,sweet",
    glass: "Coupe",
    method: "stirred",
    ice: "none",
    rim: "none",
    garnish: "Orange twist",
    family: "Spirit-forward",
    tags: "rum, Cuban, classic",
    about:
      "Havana, 1920s. Named for a Cuban president (accounts say Mario García Menocal or Gerardo Machado), it was a favorite of Americans escaping Prohibition. A rum Manhattan, of sorts.",
    notes:
      "Blanc (bianco) vermouth is closest to the Cuban original; dry vermouth makes it drier. Real grenadine matters here: it's in your house syrups.",
    steps: [
      "Add everything to a mixing glass with ice.",
      "Stir about 20 seconds.",
      "Strain into a chilled coupe and express the orange twist over the top.",
    ],
    items: [
      { name: "White Rum", amount: 1.5, unit: "oz", category: "spirit", abv: 40 },
      { name: "Dry Vermouth", amount: 0.75, unit: "oz", category: "wine", abv: 18, note: "blanc vermouth is closest" },
      { name: "Orange Curaçao", amount: 0.25, unit: "oz", category: "liqueur", abv: 40 },
      { name: "Grenadine", amount: 1, unit: "barspoon", category: "syrup" },
    ],
  },
  {
    name: "Zombie",
    sourceType: "video",
    source: ANDERS,
    sourceUrl: yt("_eCla7H-TA0"),
    tastes: "fruity,boozy,sour",
    glass: "Collins",
    method: "blended",
    ice: "crushed",
    rim: "none",
    garnish: "Mint sprig",
    family: "Tiki",
    tags: "rum, tiki, strong",
    about:
      "Hollywood, 1934. Donn Beach (Don the Beachcomber) created it and kept the recipe in code, limiting guests to two. Jeff \"Beachbum\" Berry finally cracked the 1934 recipe in 2007.",
    notes:
      "A strong one: about four ounces of rum. Don the Beachcomber allowed two per guest; take it slow. Grapefruit juice plus cinnamon syrup is Donn's Mix; cinnamon syrup is in your house syrups. Flash-blend for 5 seconds, or shake hard with crushed ice.",
    steps: [
      "Add everything to a blender with 6 oz crushed ice.",
      "Flash-blend for about 5 seconds.",
      "Pour into the glass, top with more crushed ice and add the mint sprig.",
    ],
    items: [
      { name: "Aged Rum", amount: 1.5, unit: "oz", category: "spirit", abv: 40, note: "gold Puerto Rican" },
      { name: "Jamaican Rum", amount: 1.5, unit: "oz", category: "spirit", abv: 43 },
      { name: "Overproof Demerara Rum", amount: 1, unit: "oz", category: "spirit", abv: 75.5, note: "151 proof" },
      { name: "Lime Juice", amount: 0.75, unit: "oz", category: "juice" },
      { name: "Grapefruit Juice", amount: 0.5, unit: "oz", category: "juice" },
      { name: "Cinnamon Syrup", amount: 0.25, unit: "oz", category: "syrup" },
      { name: "Falernum", amount: 0.5, unit: "oz", category: "liqueur", abv: 11 },
      { name: "Grenadine", amount: 1, unit: "barspoon", category: "syrup" },
      { name: "Angostura Bitters", amount: 1, unit: "dash", category: "bitters", abv: 44.7 },
      { name: "Absinthe", amount: 6, unit: "drop", category: "spirit", abv: 60 },
    ],
  },
  {
    name: "Enzoni",
    sourceType: "video",
    source: STEVE,
    sourceUrl: yt("1kKgoGVVFmc"),
    tastes: "bitter,fruity,sour",
    glass: "Rocks",
    method: "muddled",
    ice: "cubes",
    rim: "none",
    garnish: "Green grapes on a pick",
    family: "Sour",
    tags: "gin, Campari, fruity",
    about:
      "New York, 2003. Vincenzo Errico created it at Milk & Honey: a Negroni crossed with a gin sour, softened with muddled grapes. Steve calls it his favourite modern classic.",
    notes:
      "Seedless green grapes work best. Muddle them well before adding the rest, then double strain so no skins get through.",
    steps: [
      "Muddle the grapes in the shaker until they're well crushed.",
      "Add the rest with ice and shake hard.",
      "Double strain over fresh ice and add the grape pick.",
    ],
    items: [
      { name: "Green Grapes", amount: 5, unit: "each", category: "other" },
      { name: "Gin", amount: 1, unit: "oz", category: "spirit", abv: 40 },
      { name: "Campari", amount: 1, unit: "oz", category: "liqueur", abv: 24 },
      { name: "Lemon Juice", amount: 0.75, unit: "oz", category: "juice" },
      { name: "Simple Syrup", amount: 0.5, unit: "oz", category: "syrup" },
    ],
  },
  {
    name: "Sidecar",
    sourceType: "video",
    source: STEVE,
    sourceUrl: yt("HtZamU4tGA4"),
    tastes: "sour,boozy",
    glass: "Coupe",
    method: "shaken",
    ice: "none",
    rim: "sugar",
    rimNote: "half rim, optional",
    garnish: "Orange twist",
    family: "Sour",
    tags: "brandy, citrus, classic",
    about:
      "Paris or London, around the end of World War I. Harry's New York Bar and London's Buck's Club both claim it; the story goes it was named for an officer who rode up in a motorcycle sidecar.",
    notes:
      "Steve uses Cointreau; your Grand Marnier makes it rounder and richer. Taste and add a little syrup if your lemons are sharp.",
    steps: [
      "Sugar half the rim of a chilled coupe, if you like.",
      "Shake everything hard with ice.",
      "Strain into the coupe and express the orange twist.",
    ],
    items: [
      { name: "Brandy", amount: 1.5, unit: "oz", category: "spirit", abv: 40 },
      { name: "Orange Curaçao", amount: 0.75, unit: "oz", category: "liqueur", abv: 40, note: "or Cointreau" },
      { name: "Lemon Juice", amount: 0.75, unit: "oz", category: "juice" },
    ],
  },
  {
    name: "Spiced Rum Flip",
    sourceType: "video",
    source: STEVE,
    sourceUrl: yt("apRQoKty3-E"),
    tastes: "creamy,sweet,boozy",
    glass: "Coupe",
    method: "shaken",
    ice: "none",
    rim: "none",
    garnish: "Grated nutmeg",
    family: "Flip",
    tags: "rum, egg, dessert",
    about:
      "England, 1690s. The first flips were ale, rum and sugar heated with a red-hot poker until they foamed. By the late 1800s the flip had become spirit, sugar and a whole egg, shaken cold.",
    notes:
      "Use a fresh egg. Shake it without ice first (a dry shake) to whip it up, then shake again with ice. Grate the nutmeg fresh: it makes the drink.",
    steps: [
      "Add everything to the shaker and shake hard without ice.",
      "Add ice and shake again until very cold.",
      "Strain into a chilled coupe and grate nutmeg over the top.",
    ],
    items: [
      { name: "Spiced Rum", amount: 2, unit: "oz", category: "spirit", abv: 35 },
      { name: "Demerara Syrup", amount: 0.5, unit: "oz", category: "syrup" },
      { name: "Whole Egg", amount: 1, unit: "each", category: "other" },
    ],
  },
  {
    name: "Jungle Bird",
    sourceType: "video",
    source: STEVE,
    sourceUrl: yt("LZGK5VLWvME"),
    tastes: "bitter,fruity,sour",
    glass: "Rocks",
    method: "shaken",
    ice: "large cube",
    rim: "none",
    garnish: "Pineapple wedge",
    family: "Tiki",
    tags: "rum, Campari, tropical",
    about:
      "Kuala Lumpur, 1978. Jeffrey Ong created it at the Aviary Bar in the Hilton as a welcome drink. Bartenders in New York revived it around 2010, and it's now a modern tiki classic.",
    notes:
      "Dark Jamaican or blackstrap rum gives it the deep, molasses flavour; your aged rum makes a lighter version. Unsweetened pineapple juice shakes up into a lovely foam.",
    steps: [
      "Shake everything hard with ice.",
      "Strain over a large cube or fresh ice.",
      "Add the pineapple wedge.",
    ],
    items: [
      { name: "Aged Rum", amount: 1.5, unit: "oz", category: "spirit", abv: 40, note: "dark or blackstrap is classic" },
      { name: "Campari", amount: 0.75, unit: "oz", category: "liqueur", abv: 24 },
      { name: "Pineapple Juice", amount: 1.5, unit: "oz", category: "juice" },
      { name: "Lime Juice", amount: 0.5, unit: "oz", category: "juice" },
      { name: "Demerara Syrup", amount: 0.5, unit: "oz", category: "syrup" },
    ],
  },
  {
    name: "Penicillin",
    sourceType: "video",
    source: STEVE,
    sourceUrl: yt("KYixmx56Agk"),
    tastes: "sour,sweet,boozy",
    glass: "Rocks",
    method: "shaken",
    ice: "large cube",
    rim: "none",
    garnish: "Candied ginger",
    family: "Sour",
    tags: "Scotch, ginger, smoky",
    about:
      "New York, 2005. Sam Ross created it at Milk & Honey, and it's one of the most famous modern classics. The smoky Islay float on top is what makes it.",
    notes:
      "Float the Islay Scotch gently over the back of a bar spoon so it stays on top. Honey-ginger syrup is in your house syrups. A smoky mezcal float is a fun swap.",
    steps: [
      "Shake the blended Scotch, lemon and honey-ginger syrup hard with ice.",
      "Strain over a large cube.",
      "Float the Islay Scotch on top and add the candied ginger.",
    ],
    items: [
      { name: "Blended Scotch", amount: 2, unit: "oz", category: "spirit", abv: 40 },
      { name: "Lemon Juice", amount: 0.75, unit: "oz", category: "juice" },
      { name: "Honey-Ginger Syrup", amount: 0.75, unit: "oz", category: "syrup" },
      { name: "Islay Scotch", amount: 0.25, unit: "oz", category: "spirit", abv: 43, note: "float" },
    ],
  },
];

/** House syrups the new recipes need. */
export const VIDEO_PREPS: StarterPrep[] = [
  {
    slug: "cinnamon-syrup",
    name: "Cinnamon Syrup",
    summary: "1 : 1 sugar and water, simmered with cinnamon sticks",
    makes: { name: "Cinnamon Syrup", category: "syrup" },
    yieldMl: 326,
    keepsDays: 30,
    method: [
      "Break the cinnamon sticks and simmer them in the water for 5 minutes.",
      "Stir in the sugar until dissolved, then take it off the heat.",
      "Let it steep until cool (or overnight for more spice), strain, bottle and refrigerate.",
    ],
    notes: "For the Zombie (with grapefruit juice it makes Donn's Mix) and other tiki drinks. Lovely in an Old Fashioned too.",
    items: [
      { label: "White sugar", amount: 200, measure: "g", gramsPerCup: 200 },
      { label: "Water", amount: 200, measure: "ml" },
      { label: "Cinnamon sticks", amount: 3, measure: "each" },
    ],
  },
  {
    slug: "honey-ginger-syrup",
    name: "Honey-Ginger Syrup",
    summary: "Honey, water and fresh ginger",
    makes: { name: "Honey-Ginger Syrup", category: "syrup" },
    yieldMl: 475,
    keepsDays: 14,
    method: [
      "Peel and slice the ginger and simmer it in the water for 5 minutes.",
      "Take it off the heat and stir in the honey.",
      "Let it steep 30 minutes, strain, bottle and refrigerate.",
    ],
    notes: "For the Penicillin. Want more fire? Leave the ginger in longer, or juice it instead.",
    items: [
      { label: "Fresh ginger", amount: 100, measure: "g" },
      { label: "Water", amount: 237, measure: "ml" },
      { label: "Honey", amount: 340, measure: "g", gramsPerCup: 340 },
    ],
  },
];

/** "I'm out of this" swaps for the new ingredients: [ingredient, stand-in, how it changes the drink]. */
export const VIDEO_SWAPS: [string, string, string][] = [
  ["Jamaican Rum", "Aged Rum", "Less funky, still good."],
  ["Aged Rum", "Jamaican Rum", "Funkier and fruitier."],
  ["Overproof Demerara Rum", "Aged Rum", "Gentler; the drink loses some kick."],
  ["Chocolate Bitters", "Angostura Bitters", "Spicier, less chocolatey."],
  ["Cinnamon Syrup", "Demerara Syrup", "Loses the spice; use two-thirds as much."],
  ["Honey-Ginger Syrup", "Honey Syrup", "Muddle a slice of fresh ginger in the shaker."],
  ["Blended Scotch", "Bourbon", "Sweeter, with no smoke."],
  ["Islay Scotch", "Mezcal", "Smoky in a different, earthier way."],
  ["Whole Egg", "Egg White", "Lighter and less rich."],
  ["Cachaça", "White Rum", "Cleaner and less grassy."],
  ["Reposado Tequila", "Blanco Tequila", "Brighter, with less oak."],
  ["Blanco Tequila", "Reposado Tequila", "Rounder, with a little oak."],
  ["Mezcal", "Blanco Tequila", "No smoke; a cleaner agave drink."],
  ["Brandy", "Bourbon", "Bolder and spicier."],
  ["Grapefruit Juice", "Lime Juice", "Sharper; use a little less."],
];
