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

describe("arranging and framing the story photos", () => {
  it("keeps the order the bartender picks, and new photos go last", async () => {
    const { openDb } = await import("@/server/db");
    const s = await import("@/server/story");
    const d = openDb(":memory:").db;
    const a = s.addStoryPhoto("s1-aaaaaaa0000", "finished", d)!;
    const b = s.addStoryPhoto("s1-bbbbbbb0000", "progress", d)!;
    const c = s.addStoryPhoto("s1-ccccccc0000", "finished", d)!;
    expect(s.listStoryPhotos(d).map((p) => p.id)).toEqual([a, b, c]);
    expect(s.setStoryOrder([c, a, b], d)).toBe(true);
    expect(s.listStoryPhotos(d).map((p) => p.id)).toEqual([c, a, b]);
    expect(s.setStoryOrder([c, a], d)).toBe(false);
    expect(s.setStoryOrder([c, a, a], d)).toBe(false);
    const e = s.addStoryPhoto("s1-eeeeeee0000", "progress", d)!;
    expect(s.listStoryPhotos(d).map((p) => p.id)).toEqual([c, a, b, e]);
  });

  it("frames a photo without changing it, and reads only sensible framings", async () => {
    const { openDb } = await import("@/server/db");
    const s = await import("@/server/story");
    const { parseFraming } = await import("@/lib/story-text");
    const d = openDb(":memory:").db;
    const id = s.addStoryPhoto("s1-aaaaaaa0000", "finished", d)!;
    expect(s.listStoryPhotos(d)[0]!.framing).toBeNull();
    s.setStoryFraming(id, { x: 0, y: 0.2, w: 1, h: 0.32 }, d);
    expect(s.listStoryPhotos(d)[0]).toMatchObject({ photo: "s1-aaaaaaa0000", framing: { x: 0, y: 0.2, w: 1, h: 0.32 } });
    s.setStoryFraming(id, { whole: true }, d);
    expect(s.listStoryPhotos(d)[0]!.framing).toEqual({ whole: true });
    s.setStoryFraming(id, null, d);
    expect(s.listStoryPhotos(d)[0]!.framing).toBeNull();
    expect(parseFraming('{"x":0.5,"y":0,"w":0.8,"h":1}')).toBeNull();
    expect(parseFraming("nope")).toBeNull();
  });
});

describe("portrait photo in the 16:9 frame", () => {
  it("covers the frame and moves up and down", async () => {
    const { clampView, viewToCrop, cropToView } = await import("@/components/photo-crop");
    // 900 x 1600 portrait photo in a 320 x 180 frame: at zoom 1 it is 320 x 568.9, so only up/down moves.
    const v = clampView({ z: 1, ox: 40, oy: -200 }, 900, 1600, 320, 180);
    expect(v.ox).toBe(0);
    expect(v.oy).toBe(-200);
    const c = viewToCrop(v, 900, 1600, 320, 180);
    expect(c.w).toBe(1);
    expect(c.h).toBeCloseTo(180 / 568.89, 3);
    expect(cropToView(c, 900, 1600, 320, 180).oy).toBeCloseTo(-200, 0);
  });
});
