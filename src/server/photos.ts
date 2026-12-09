import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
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
export type PhotoKind = "b" | "g" | "d"; // bottle, glass, drink

export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

const KEY = /^[bgd]\d{1,9}-[a-z0-9]{6,20}$/;
const FILE = /^([bgd]\d{1,9}-[a-z0-9]{6,20})-(full|sq|th)\.webp$/;

export const photosDir = () => path.join(dataDir(), "photos");
export const isPhotoKey = (key: string) => KEY.test(key);
export const photoUrl = (key: string, size: PhotoSize) => `/photos/${key}-${size}.webp`;

/** Resizes an uploaded image, saves all sizes and returns the new key. Throws if it isn't an image. */
export async function storePhoto(kind: PhotoKind, id: number, input: Buffer): Promise<string> {
  const key = `${kind}${id}-${Date.now().toString(36)}${crypto.randomBytes(2).toString("hex")}`;
  const dir = photosDir();
  await fs.mkdir(dir, { recursive: true });
  // .rotate() applies the phone's orientation flag, then drops it with the rest of the metadata.
  const base = sharp(input, { failOn: "error", limitInputPixels: 60_000_000 }).rotate();
  const square = (px: number) => base.clone().resize(px, px, { fit: "cover", position: "attention" });
  await Promise.all([
    base
      .clone()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path.join(dir, `${key}-full.webp`)),
    square(600).webp({ quality: 78 }).toFile(path.join(dir, `${key}-sq.webp`)),
    square(200).webp({ quality: 75 }).toFile(path.join(dir, `${key}-th.webp`)),
  ]);
  return key;
}

/** Removes every size of a photo. Missing files are fine. */
export async function deletePhoto(key: string | null | undefined): Promise<void> {
  if (!key || !isPhotoKey(key)) return;
  await Promise.all(
    PHOTO_SIZES.map((s) => fs.rm(path.join(photosDir(), `${key}-${s}.webp`), { force: true })),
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
