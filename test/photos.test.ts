import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { listBar, listGlasses, saveBottle, setGlassPhoto, setIngredientPhoto } from "@/server/bar";
import { parseBottle } from "@/server/label";
import { deletePhoto, isPhotoKey, readPhotoFile, storePhoto } from "@/server/photos";

let db: Db;
let tmp: string;
const find = (name: string) => listBar(db).flatMap((g) => g.items).find((i) => i.name === name)!;

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lounge-photos-"));
  process.env.DATA_DIR = tmp;
});
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
beforeEach(() => {
  db = openDb(":memory:").db;
});

describe("photos", () => {
  it("stores three WebP sizes and deletes them again", async () => {
    const jpeg = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#a0522d" } }).jpeg().toBuffer();
    const key = await storePhoto("b", 7, jpeg);
    expect(isPhotoKey(key)).toBe(true);
    const full = await sharp((await readPhotoFile(`${key}-full.webp`))!).metadata();
    expect([full.format, full.width, full.height]).toEqual(["webp", 1600, 1067]);
    const th = await sharp((await readPhotoFile(`${key}-th.webp`))!).metadata();
    expect([th.width, th.height]).toEqual([200, 200]);
    await deletePhoto(key);
    expect(await readPhotoFile(`${key}-sq.webp`)).toBeNull();
  });

  it("refuses files that aren't images and odd file names", async () => {
    await expect(storePhoto("b", 1, Buffer.from("not a photo"))).rejects.toThrow();
    expect(await readPhotoFile("../cocktails.db")).toBeNull();
    expect(await readPhotoFile("b1-abcdef-full.png")).toBeNull();
  });

  it("a bottle photo marks it in stock and returns the old photo", () => {
    const gin = find("Gin");
    expect(setIngredientPhoto(gin.id, "b1-aaaaaa", db)).toEqual({ found: true, old: null });
    expect(find("Gin")).toMatchObject({ inStock: true, photo: "b1-aaaaaa" });
    expect(setIngredientPhoto(gin.id, "b1-bbbbbb", db).old).toBe("b1-aaaaaa");
    expect(setIngredientPhoto(99999, "b1-cccccc", db).found).toBe(false);
  });

  it("a glass photo marks it owned", () => {
    const coupe = listGlasses(db).find((g) => g.name === "Coupe")!;
    setGlassPhoto(coupe.id, "g4-aaaaaa", db);
    expect(listGlasses(db).find((g) => g.name === "Coupe")).toMatchObject({ owned: true, photo: "g4-aaaaaa" });
  });
});

describe("saving a bottle from a photo", () => {
  it("updates the matching bottle with its brand", () => {
    const tequila = find("Blanco tequila");
    const r = saveBottle({ matchId: tequila.id, name: "x", category: "spirit", abv: 40, brand: " Espolòn  Blanco " }, db);
    expect(r).toEqual({ ok: true, id: tequila.id });
    expect(find("Blanco tequila")).toMatchObject({ inStock: true, brand: "Espolòn Blanco", abv: 40 });
  });

  it("adds a new bottle when nothing matches", () => {
    const r = saveBottle({ matchId: null, name: "Mezcal", category: "spirit", abv: 45, brand: "Del Maguey Vida" }, db);
    expect(r.ok).toBe(true);
    expect(find("Mezcal")).toMatchObject({ inStock: true, brand: "Del Maguey Vida" });
  });
});

describe("label answers", () => {
  const names = ["Blanco tequila", "Gin"];
  it("keeps a real match and tidies values", () => {
    expect(parseBottle({ brand: "Espolòn", name: "Tequila", category: "spirit", abv: 40, match: "blanco TEQUILA" }, names)).toEqual({
      brand: "Espolòn",
      name: "Blanco tequila",
      category: "spirit",
      abv: 40,
      match: "Blanco tequila",
    });
  });
  it("drops made-up matches, odd categories and impossible strengths", () => {
    expect(parseBottle({ brand: "", name: "Mezcal", category: "rocket", abv: 400, match: "Mezcal" }, names)).toEqual({
      brand: "",
      name: "Mezcal",
      category: "other",
      abv: null,
      match: null,
    });
  });
});
