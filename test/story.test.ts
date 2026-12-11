import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import {
  addStoryPhoto,
  DEFAULT_STORY,
  getStory,
  listStoryPhotos,
  removeStoryPhoto,
  saveStory,
  setStoryStage,
  STORY_PHOTOS_MAX,
  storyParts,
} from "@/server/story";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("our story", () => {
  it("starts with Paul's text, with the DJ link", () => {
    expect(getStory(db)).toEqual(DEFAULT_STORY);
    expect(storyParts(DEFAULT_STORY.about)).toContainEqual({ text: "DJ by night", href: "http://djpaul.local" });
  });

  it("saves edits, keeps paragraphs and tidies spaces", () => {
    expect(saveStory({ body: "  First   part.\r\n\r\n\n Second. ", about: "", fact: "Cheers ", ps: "" }, db)).toEqual({ ok: true });
    expect(getStory(db)).toEqual({ body: "First part.\n\nSecond.", about: "", fact: "Cheers", ps: "" });
  });

  it("won't save an empty story", () => {
    expect(saveStory({ body: "   ", about: "x", fact: "y" }, db).ok).toBe(false);
    expect(getStory(db)).toEqual(DEFAULT_STORY);
  });

  it("only turns http and https addresses into links", () => {
    expect(storyParts("a [b](javascript:alert(1)) c")).toEqual([{ text: "a [b](javascript:alert(1)) c" }]);
    expect(storyParts("[x](https://e.com) y")).toEqual([{ text: "x", href: "https://e.com" }, { text: " y" }]);
  });

  it("adds, moves and removes photos, up to the limit", () => {
    const a = addStoryPhoto("s1-aaaaaa", "progress", db)!;
    addStoryPhoto("s1-bbbbbb", "finished", db);
    expect(listStoryPhotos(db).map((p) => p.stage)).toEqual(["progress", "finished"]);
    expect(setStoryStage(a, "finished", db)).toBe(true);
    expect(removeStoryPhoto(a, db)).toBe("s1-aaaaaa");
    expect(removeStoryPhoto(a, db)).toBeNull();
    for (let i = 1; i < STORY_PHOTOS_MAX; i++) addStoryPhoto(`s1-x${i}xxxxx`, "finished", db);
    expect(addStoryPhoto("s1-zzzzzz", "finished", db)).toBeNull();
  });
});

describe("the P.S.", () => {
  it("defaults to the tip line and drops a typed 'P.S.'", () => {
    const db = openDb(":memory:").db;
    expect(getStory(db).ps).toBe("Always compliment and tip your bartender.");
    saveStory({ body: "x", about: "", fact: "", ps: "P.S. Tip well." }, db);
    expect(getStory(db).ps).toBe("Tip well.");
  });
});
