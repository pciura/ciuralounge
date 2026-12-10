import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import { addBottle, finishBottle, listBar, listGlasses, saveBottle, setBottleLow, setBottlePhoto, setGlassPhoto } from "@/server/bar";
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

  it("a photographed bottle puts its kind in stock; a new photo returns the old one", () => {
    const gin = find("Gin");
    const b = addBottle(gin.id, { photo: "b1-aaaaaa" }, db)!;
    expect(find("Gin")).toMatchObject({ inStock: true, bottles: [{ id: b, photo: "b1-aaaaaa", low: false }] });
    expect(setBottlePhoto(b, "b1-bbbbbb", db)).toEqual({ found: true, old: "b1-aaaaaa" });
    expect(setBottlePhoto(99999, "b1-cccccc", db).found).toBe(false);
    expect(addBottle(99999, {}, db)).toBeNull();
  });

  it("tracks each bottle: low only when every bottle is low, out when the last is finished", () => {
    const ts = find("Triple sec");
    const a = addBottle(ts.id, { brand: "DeKuyper Triple Sec" }, db)!;
    const b = addBottle(ts.id, { brand: "Gran Gala" }, db)!;
    setBottleLow(a, true, db);
    expect(find("Triple sec")).toMatchObject({ inStock: true, low: false });
    setBottleLow(b, true, db);
    expect(find("Triple sec").low).toBe(true);
    expect(finishBottle(a, db)).toEqual({ found: true, photo: null });
    expect(find("Triple sec")).toMatchObject({ inStock: true, low: true });
    finishBottle(b, db);
    expect(find("Triple sec")).toMatchObject({ inStock: false, low: false, bottles: [] });
  });

  it("a glass photo marks it owned", () => {
    const coupe = listGlasses(db).find((g) => g.name === "Coupe")!;
    setGlassPhoto(coupe.id, "g4-aaaaaa", db);
    expect(listGlasses(db).find((g) => g.name === "Coupe")).toMatchObject({ owned: true, photo: "g4-aaaaaa" });
  });
});

describe("saving a bottle from a photo", () => {
  it("a match adds another bottle instead of replacing the first", () => {
    const ts = find("Triple sec");
    const first = saveBottle({ matchId: ts.id, name: "x", category: "liqueur", abv: 15, brand: " DeKuyper  Triple Sec " }, db);
    const second = saveBottle({ matchId: ts.id, name: "x", category: "liqueur", abv: null, brand: "Gran Gala" }, db);
    expect(first.ok && second.ok).toBe(true);
    expect(find("Triple sec").bottles.map((b) => b.brand)).toEqual(["DeKuyper Triple Sec", "Gran Gala"]);
    expect(find("Triple sec").abv).toBe(15);
  });

  it("can instead re-photograph a bottle we already track", () => {
    const ts = find("Triple sec");
    const r = saveBottle({ matchId: ts.id, name: "x", category: "liqueur", abv: null, brand: "Gran Gala" }, db);
    if (!r.ok) throw new Error(r.error);
    const again = saveBottle({ matchId: ts.id, replaceBottleId: r.bottleId, name: "x", category: "liqueur", abv: null, brand: "" }, db);
    expect(again).toMatchObject({ ok: true, bottleId: r.bottleId });
    expect(find("Triple sec").bottles).toHaveLength(1);
  });

  it("adds a new kind with its first bottle when nothing matches", () => {
    const r = saveBottle({ matchId: null, name: "Mezcal", category: "spirit", abv: 45, brand: "Del Maguey Vida" }, db);
    expect(r.ok).toBe(true);
    expect(find("Mezcal")).toMatchObject({ inStock: true, bottles: [{ brand: "Del Maguey Vida" }] });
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
