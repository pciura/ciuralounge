import { sql } from "drizzle-orm";
import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { SOURCE_TYPES, type SourceType } from "../../lib/source";

const createdAt = () =>
  text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);

/** The two people who use the app: Paul and Flendy. */
export { SOURCE_TYPES, type SourceType };

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  avatarColor: text("avatar_color").notNull().default("#D1AE68"),
  passwordHash: text("password_hash"),
  /** "bartender" (makes the drinks: no tab, no requests, no three-drink limit) or "guest". */
  role: text("role", { enum: ["bartender", "guest"] }).notNull().default("guest"),
  createdAt: createdAt(),
});

export const INGREDIENT_CATEGORIES = [
  "spirit",
  "liqueur",
  "wine",
  "bitters",
  "syrup",
  "juice",
  "mixer",
  "garnish",
  "other",
] as const;

/** Everything that can go in a drink. Inventory lives here: in stock, or running low. */
export const ingredients = sqliteTable("ingredients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  category: text("category", { enum: INGREDIENT_CATEGORIES }).notNull().default("other"),
  /** Alcohol by volume, 0 to 100. Used for each drink's strength. */
  abv: real("abv").notNull().default(0),
  inStock: integer("in_stock", { mode: "boolean" }).notNull().default(false),
  low: integer("low", { mode: "boolean" }).notNull().default(false),
  notes: text("notes"),
  /** Unused since bottles got their own table (kept so old data stays readable). */
  brand: text("brand"),
  /** Unused since bottles got their own table. */
  photo: text("photo"),
});

/**
 * The actual bottles on our shelf. An ingredient ("Triple Sec") can have several:
 * two brands, or a backup of the same one. It's in stock while any bottle is left.
 */
export const bottles = sqliteTable("bottles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ingredientId: integer("ingredient_id")
    .notNull()
    .references(() => ingredients.id, { onDelete: "cascade" }),
  /** What the label says, e.g. "DeKuyper Triple Sec". */
  brand: text("brand"),
  /** One photo: the stored file's base name (sizes are derived). */
  photo: text("photo"),
  low: integer("low", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const glasses = sqliteTable("glasses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  icon: text("icon").notNull(),
  owned: integer("owned", { mode: "boolean" }).notNull().default(false),
  /** One photo of our own glass: the stored file's base name. */
  photo: text("photo"),
});

export const METHODS = ["shaken", "stirred", "built", "blended", "muddled"] as const;
export const ICE = ["none", "cubes", "crushed", "large cube", "sphere"] as const;
export const RIMS = ["none", "salt", "sugar", "other"] as const;

export const recipes = sqliteTable("recipes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  glassId: integer("glass_id").references(() => glasses.id),
  method: text("method", { enum: METHODS }).notNull().default("shaken"),
  ice: text("ice", { enum: ICE }).notNull().default("cubes"),
  rim: text("rim", { enum: RIMS }).notNull().default("none"),
  rimNote: text("rim_note"),
  garnish: text("garnish"),
  instructions: text("instructions"),
  notes: text("notes"),
  /** Short history for "About this drink". */
  about: text("about"),
  /** Where the recipe came from: video, book, website or person (word of mouth). */
  sourceType: text("source_type", { enum: SOURCE_TYPES }),
  /** Its name: the channel, book, site or person. */
  source: text("source"),
  /** A link to the video or page (http/https only). */
  sourceUrl: text("source_url"),
  family: text("family"),
  tags: text("tags"),
  /** Taste notes, comma-separated keys from src/lib/tastes.ts (e.g. "sour,fruity"). */
  tastes: text("tastes"),
  /** One photo per drink: the stored file's base name (sizes are derived). */
  photo: text("photo"),
  favorite: integer("favorite", { mode: "boolean" }).notNull().default(false),
  addedBy: integer("added_by").references(() => users.id),
  createdAt: createdAt(),
});

export const UNITS = ["oz", "ml", "dash", "barspoon", "drop", "each", "top", "rinse", "pinch"] as const;

export const recipeIngredients = sqliteTable(
  "recipe_ingredients",
  {
    recipeId: integer("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredients.id),
    /** Amount in the unit below; oz amounts are stored as decimals (0.75 = ¾). */
    amount: real("amount"),
    unit: text("unit", { enum: UNITS }).notNull().default("oz"),
    optional: integer("optional", { mode: "boolean" }).notNull().default(false),
    /** A short word after the name, e.g. "or rye" or "leaves". */
    note: text("note"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.recipeId, t.ingredientId] })],
);

/** "If you're out of X, Y works" pairs, with a note on how it changes the drink. */
export const substitutes = sqliteTable(
  "substitutes",
  {
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    substituteId: integer("substitute_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    note: text("note"),
  },
  (t) => [primaryKey({ columns: [t.ingredientId, t.substituteId] })],
);

/** Each time someone makes a drink. */
export const tastings = sqliteTable("tastings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  recipeId: integer("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  madeBy: integer("made_by")
    .notNull()
    .references(() => users.id),
  madeOn: text("made_on").notNull(),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const ratings = sqliteTable(
  "ratings",
  {
    tastingId: integer("tasting_id")
      .notNull()
      .references(() => tastings.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    stars: integer("stars").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.tastingId, t.userId] })],
);

/**
 * House-made syrups and juices ("prep"): made in a batch and kept in a bottle.
 * Amounts are for one base batch that yields `yieldMl`; the screen scales them to fill our bottle.
 */
export const preps = sqliteTable("preps", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull().unique(),
  /** One line under the name, e.g. "1 : 1 sugar and water". */
  summary: text("summary"),
  /** The bar ingredient this makes (marked in stock when we make a batch). */
  ingredientId: integer("ingredient_id").references(() => ingredients.id, { onDelete: "set null" }),
  yieldMl: real("yield_ml").notNull(),
  /** Steps, one per line. */
  method: text("method").notNull(),
  /** How long it keeps in the fridge, in days. */
  keepsDays: integer("keeps_days"),
  notes: text("notes"),
  source: text("source"),
  sourceUrl: text("source_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  /** Open scaled to fill our bottle (true), or at one base batch (false, e.g. saline in a dropper). */
  fillsBottle: integer("fills_bottle", { mode: "boolean" }).notNull().default(true),
  /** Last time we made a batch (YYYY-MM-DD). */
  madeOn: text("made_on"),
});

export const PREP_MEASURES = ["g", "ml", "each"] as const;

export const prepItems = sqliteTable("prep_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  prepId: integer("prep_id")
    .notNull()
    .references(() => preps.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  /** Amount for one base batch, in grams, millilitres, or a count. */
  amount: real("amount").notNull(),
  measure: text("measure", { enum: PREP_MEASURES }).notNull(),
  /** Grams per US cup, so weighed items can also be shown in cups (sugar 200, honey 340). */
  gramsPerCup: real("grams_per_cup"),
  note: text("note"),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** Small app settings, e.g. the size of our syrup bottles. */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const REQUEST_STATUS = ["open", "made", "declined"] as const;

/**
 * "Could you make me this tonight?": one person asks the other for a drink.
 * Shown as a banner on the other person's Make Now until answered or the night ends.
 */
export const drinkRequests = sqliteTable("drink_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  recipeId: integer("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  requestedBy: integer("requested_by")
    .notNull()
    .references(() => users.id),
  /** The evening it belongs to (YYYY-MM-DD, local; a night runs until 5 AM). */
  barDay: text("bar_day").notNull(),
  status: text("status", { enum: REQUEST_STATUS }).notNull().default("open"),
  answeredBy: integer("answered_by").references(() => users.id),
  answeredAt: text("answered_at"),
  createdAt: createdAt(),
});

/**
 * Buying guide for one bar ingredient: top, mid and budget picks from Claude,
 * kept so the guide opens instantly in the store and isn't asked again for months.
 */
export const buyingGuides = sqliteTable("buying_guides", {
  ingredientId: integer("ingredient_id")
    .primaryKey()
    .references(() => ingredients.id, { onDelete: "cascade" }),
  /** JSON: the picks (see src/server/guide.ts). */
  picks: text("picks").notNull(),
  createdAt: createdAt(),
});

/** One drink had by one person, for the three-drink house rule. A night runs until 5 AM. */
export const rounds = sqliteTable("rounds", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  personId: integer("person_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  recipeId: integer("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  barDay: text("bar_day").notNull(),
  /** "make": poured on Make It; "request": someone made their request. */
  source: text("source", { enum: ["make", "request"] }).notNull(),
  /**
   * Who drinks it: "u<user id>" or "g1".."g5" for a guest. Then person_id is whose phone poured it.
   * Older rows have no drinker: person_id was the drinker.
   */
  drinker: text("drinker"),
  createdAt: createdAt(),
});

/** Photos for "Our Story" on the Our Bar page: the bar being built, and the finished bar. */
export const STORY_STAGES = ["progress", "finished"] as const;
export const storyPhotos = sqliteTable("story_photos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  photo: text("photo").notNull(),
  stage: text("stage", { enum: STORY_STAGES }).notNull().default("finished"),
  /** Order in the carousel (the bartender arranges them). */
  sortOrder: integer("sort_order").notNull().default(0),
  /** How it's framed in the carousel: a crop {x,y,w,h} as fractions of the photo, {"whole":true}, or null (centred). The photo itself isn't changed. */
  framing: text("framing"),
  createdAt: createdAt(),
});
