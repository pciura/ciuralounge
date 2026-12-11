import { asc, eq, sql } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { settings, storyPhotos } from "./db/schema";
import { parseFraming, type Framing, type Story, type StoryPhoto, type StoryStage } from "../lib/story-text";

const db = (d?: Db) => d ?? getDb().db;

export { storyParts, type Story, type StoryPhoto, type StoryStage } from "../lib/story-text";

/** Paul's text (2026-12-11); he edits it in the app. Links are written [words](http://address). */
export const DEFAULT_STORY: Story = {
  body: "Est. 2025. The Ciura's Cocktail Lounge started life as a breakfast nook nobody used. Paul built every cabinet and the bar itself, topped it with cherry, and added a built-in fridge. LED strips sync to the DJ rig, and the back bar holds the bottles up top, with coffee and storage below.",
  about:
    "Paul, from Warsaw, Poland, is an avid woodworker (on hiatus thanks to the price of lumber), a photographer, an IT director by day and a [DJ by night](http://djpaul.local), but only at the house.",
  fact: "The bartender doesn't drink. He'll mix you anything on the menu, then pour himself a Cabernet. It's quality control for the wine list.",
  ps: "Always compliment and tip your bartender.",
};
export const STORY_MAX = { body: 900, about: 400, fact: 300, ps: 160 };
export const STORY_PHOTOS_MAX = 24;

const get = (key: string, d?: Db) => db(d).select().from(settings).where(eq(settings.key, key)).get()?.value;
const put = (key: string, value: string, d?: Db) =>
  db(d).insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } }).run();

export function getStory(d?: Db): Story {
  return {
    body: get("story_body", d) ?? DEFAULT_STORY.body,
    about: get("story_about", d) ?? DEFAULT_STORY.about,
    fact: get("story_fact", d) ?? DEFAULT_STORY.fact,
    ps: get("story_ps", d) ?? DEFAULT_STORY.ps,
  };
}

/** Saves the story. Blank lines between paragraphs are kept; the line about Paul, the fun fact and the P.S. may be empty. */
export function saveStory(input: { body: unknown; about: unknown; fact: unknown; ps?: unknown }, d?: Db): { ok: true } | { ok: false; error: string } {
  const clean = (v: unknown, max: number) =>
    typeof v === "string"
      ? v
          .replace(/\r/g, "")
          .split(/\n{2,}/)
          .map((p) => p.replace(/\s+/g, " ").trim())
          .filter(Boolean)
          .join("\n\n")
          .slice(0, max)
      : "";
  const body = clean(input.body, STORY_MAX.body);
  if (!body) return { ok: false, error: "The story needs a few words." };
  put("story_body", body, d);
  put("story_about", clean(input.about, STORY_MAX.about), d);
  put("story_fact", clean(input.fact, STORY_MAX.fact), d);
  put("story_ps", clean(input.ps, STORY_MAX.ps).replace(/^P\.?\s*S\.?:?\s*/i, ""), d);
  return { ok: true };
}

/** The photos in the order the bartender arranged them. */
export function listStoryPhotos(d?: Db): StoryPhoto[] {
  return db(d)
    .select({ id: storyPhotos.id, photo: storyPhotos.photo, stage: storyPhotos.stage, framing: storyPhotos.framing })
    .from(storyPhotos)
    .orderBy(asc(storyPhotos.sortOrder), asc(storyPhotos.id))
    .all()
    .map((p) => ({ ...p, framing: parseFraming(p.framing) }));
}

/** New photos go at the end. */
export function addStoryPhoto(photo: string, stage: StoryStage, d?: Db): number | null {
  if (listStoryPhotos(d).length >= STORY_PHOTOS_MAX) return null;
  const last = db(d).select({ n: sql<number>`coalesce(max(${storyPhotos.sortOrder}), 0)` }).from(storyPhotos).get()?.n ?? 0;
  return db(d).insert(storyPhotos).values({ photo, stage, sortOrder: last + 1 }).returning({ id: storyPhotos.id }).get().id;
}

/** Puts the photos in this order. The list must hold every photo exactly once. */
export function setStoryOrder(ids: number[], d?: Db): boolean {
  const have = listStoryPhotos(d).map((p) => p.id);
  if (ids.length !== have.length || new Set(ids).size !== ids.length || !ids.every((id) => have.includes(id))) return false;
  db(d).transaction((tx) => ids.forEach((id, i) => tx.update(storyPhotos).set({ sortOrder: i + 1 }).where(eq(storyPhotos.id, id)).run()));
  return true;
}

/** How one photo sits in the carousel (the photo file itself is never changed, so it can be redone any time). */
export function setStoryFraming(id: number, framing: Framing, d?: Db): boolean {
  return db(d).update(storyPhotos).set({ framing: framing ? JSON.stringify(framing) : null }).where(eq(storyPhotos.id, id)).run().changes > 0;
}

export function setStoryStage(id: number, stage: StoryStage, d?: Db): boolean {
  return db(d).update(storyPhotos).set({ stage }).where(eq(storyPhotos.id, id)).run().changes > 0;
}

/** Removes a story photo; returns its file key so the files can be deleted too. */
export function removeStoryPhoto(id: number, d?: Db): string | null {
  const row = db(d).select({ photo: storyPhotos.photo }).from(storyPhotos).where(eq(storyPhotos.id, id)).get();
  if (!row) return null;
  db(d).delete(storyPhotos).where(eq(storyPhotos.id, id)).run();
  return row.photo;
}

