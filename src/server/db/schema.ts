import { sql } from "drizzle-orm";
import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

const createdAt = () =>
  text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);

/** The two people who use the app: Paul and Flendy. */
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  avatarColor: text("avatar_color").notNull().default("#D1AE68"),
  passwordHash: text("password_hash"),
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
  /** The bottle we actually own, e.g. "Espolòn Blanco" for "Blanco tequila". */
  brand: text("brand"),
  /** One photo of the bottle: the stored file's base name (sizes are derived). */
  photo: text("photo"),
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
  family: text("family"),
  tags: text("tags"),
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
