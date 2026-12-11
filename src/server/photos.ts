import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { dataDir } from "./db";

/**
 * Photos are stored once, as WebP, in a few sizes:
 * - `full`: up to 1600 px on the long side, for the full-screen view
 * - `sq`: 600 px square, for cards and the gallery
 * - `th`: 200 px square, for list thumbnails
 * The key (e.g. "b12-lq3x9k2f") changes with every new photo, so browsers may cache files forever.
 */
export const PHOTO_SIZES = ["full", "sq", "th"] as const;
export type PhotoSize = (typeof PHOTO_SIZES)[number];
export type PhotoKind = "b" | "g" | "d" | "s"; // bottle, glass, drink, story

export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

const KEY = /^[bgds]\d{1,9}-[a-z0-9]{6,20}$/;
const FILE = /^([bgds]\d{1,9}-[a-z0-9]{6,20})-(full|sq|th)\.webp$/;

export const photosDir = () => path.join(dataDir(), "photos");
export const isPhotoKey = (key: string) => KEY.test(key);
export const photoUrl = (key: string, size: PhotoSize) => `/photos/${key}-${size}.webp`;

/** A square crop picked on the phone, as fractions of the (upright) photo's width and height. */
export type Crop = { x: number; y: number; w: number; h: number };

/** Reads a crop sent by the phone; anything odd gives null (the server then picks the square itself). */
export function parseCrop(raw: unknown): Crop | null {
  if (typeof raw !== "string" || raw.length > 200) return null;
  try {
    const c = JSON.parse(raw) as Record<string, unknown>;
    const x = Number(c.x), y = Number(c.y), w = Number(c.w), h = Number(c.h);
    if (![x, y, w, h].every(Number.isFinite)) return null;
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x >= 1 || y >= 1 || w > 1.001 || h > 1.001) return null;
    return { x, y, w, h };
  } catch {
    return null;
  }
}

/** The crop in pixels: a square inside the image. */
export function cropRect(width: number, height: number, c: Crop) {
  const size = Math.max(1, Math.min(width, height, Math.round(Math.min(c.w * width, c.h * height))));
  const clamp = (v: number, max: number) => Math.min(Math.max(0, Math.round(v)), max);
  return { left: clamp(c.x * width, width - size), top: clamp(c.y * height, height - size), width: size, height: size };
}

const newKey = (kind: PhotoKind | string, id: number | string, stamp = Date.now().toString(36)) =>
  `${kind}${id}-${stamp}${crypto.randomBytes(2).toString("hex")}`;

const cropFile = (key: string) => path.join(photosDir(), `${key}-crop.json`);

/** The crop chosen for a photo, so Adjust starts where it was left. Null if the server picked the square. */
export async function readCrop(key: string | null | undefined): Promise<Crop | null> {
  if (!key || !isPhotoKey(key)) return null;
  try {
    return parseCrop(await fs.readFile(cropFile(key), "utf8"));
  } catch {
    return null;
  }
}

/** Writes the two square sizes, from the crop if there is one, else the most interesting square. */
async function writeSquares(key: string, image: Sharp, crop: Crop | null) {
  const dir = photosDir();
  let src = image;
  if (crop) {
    await fs.writeFile(cropFile(key), JSON.stringify(crop));
    const { data, info } = await image.clone().toBuffer({ resolveWithObject: true });
    src = sharp(data).extract(cropRect(info.width, info.height, crop));
  }
  const square = (px: number) => src.clone().resize(px, px, { fit: "cover", position: crop ? "centre" : "attention" });
  await Promise.all([
    square(600).webp({ quality: 78 }).toFile(path.join(dir, `${key}-sq.webp`)),
    square(200).webp({ quality: 75 }).toFile(path.join(dir, `${key}-th.webp`)),
  ]);
}

/** Resizes an uploaded image, saves all sizes and returns the new key. Throws if it isn't an image. */
export async function storePhoto(kind: PhotoKind, id: number, input: Buffer, crop: Crop | null = null): Promise<string> {
  const key = newKey(kind, id);
  const dir = photosDir();
  await fs.mkdir(dir, { recursive: true });
  // .rotate() applies the phone's orientation flag, then drops it with the rest of the metadata.
  const base = sharp(input, { failOn: "error", limitInputPixels: 60_000_000 }).rotate();
  await Promise.all([
    base
      .clone()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path.join(dir, `${key}-full.webp`)),
    writeSquares(key, base, crop),
  ]);
  return key;
}

/**
 * Moves the square crop of a stored photo. The whole picture is kept in `full`, so it can be re-cropped any time.
 * Returns a new key (same time stamp, so "taken" dates don't change), or null if the photo is missing.
 */
export async function recropPhoto(oldKey: string, crop: Crop): Promise<string | null> {
  const m = /^([bgd])(\d+)-([a-z0-9]+)[a-f0-9]{4}$/.exec(oldKey);
  const full = await readPhotoFile(`${oldKey}-full.webp`);
  if (!m || !full) return null;
  const key = newKey(m[1]!, m[2]!, m[3]!);
  const dir = photosDir();
  await fs.writeFile(path.join(dir, `${key}-full.webp`), full);
  await writeSquares(key, sharp(full), crop);
  return key;
}

/** Removes every size of a photo. Missing files are fine. */
export async function deletePhoto(key: string | null | undefined): Promise<void> {
  if (!key || !isPhotoKey(key)) return;
  await Promise.all(
    [...PHOTO_SIZES.map((s) => path.join(photosDir(), `${key}-${s}.webp`)), cropFile(key)].map((f) => fs.rm(f, { force: true })),
  );
}

/** Reads one stored photo file by its public file name, or null if the name or file is not valid. */
export async function readPhotoFile(name: string): Promise<Buffer | null> {
  if (!FILE.test(name)) return null;
  try {
    return await fs.readFile(path.join(photosDir(), name));
  } catch {
    return null;
  }
}

/** A smaller JPEG copy for sending to label reading (keeps the request small and quick). */
export async function labelImage(input: Buffer): Promise<Buffer> {
  return sharp(input, { failOn: "error", limitInputPixels: 60_000_000 })
    .rotate()
    .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();
}
