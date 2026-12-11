/** Shrinks a phone photo before upload (max 2000 px, JPEG) so uploads stay small and quick. */
export async function shrinkPhoto(file: File, max = 2000): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.86));
    return blob ?? file;
  } catch {
    // Older browsers, or a format the browser can't draw: the server resizes it anyway.
    return file;
  }
}

export type BarPhotoKind = "bottle" | "glass" | "ingredient" | "drink";

async function post(url: string, form: FormData): Promise<Record<string, unknown>> {
  const res = await fetch(url, { method: "POST", body: form });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(typeof body.error === "string" ? body.error : "Something went wrong. Try again.");
  return body;
}

/** The square part of a photo to show, as fractions of its width and height. */
export type Crop = { x: number; y: number; w: number; h: number };

export async function uploadBarPhoto(kind: BarPhotoKind, id: number, photo: Blob, crop?: Crop): Promise<string> {
  const form = new FormData();
  form.set("kind", kind);
  form.set("id", String(id));
  form.set("photo", photo, "photo.jpg");
  if (crop) form.set("crop", JSON.stringify(crop));
  return String((await post("/api/bar/photo", form)).photo);
}

/** Moves the square crop of a drink's current photo. */
export async function recropDrinkPhoto(id: number, crop: Crop): Promise<string> {
  const form = new FormData();
  form.set("kind", "drink");
  form.set("id", String(id));
  form.set("recrop", "1");
  form.set("crop", JSON.stringify(crop));
  return String((await post("/api/bar/photo", form)).photo);
}

export async function removeBarPhoto(kind: BarPhotoKind, id: number): Promise<void> {
  const form = new FormData();
  form.set("kind", kind);
  form.set("id", String(id));
  form.set("remove", "1");
  await post("/api/bar/photo", form);
}

export type BottleScan = {
  brand: string;
  name: string;
  category: string;
  abv: number | null;
  matchId: number | null;
  /** Bottles we already have of the matching ingredient. */
  existing: { id: number; brand: string | null }[];
};
export type GlassScan = { matchId: number | null; description: string };
export type ScanResult =
  | { enabled: false }
  | { enabled: true; error?: string; bottle?: BottleScan; glass?: GlassScan };

export async function scanPhoto(kind: "bottle" | "glass", photo: Blob): Promise<ScanResult> {
  const form = new FormData();
  form.set("kind", kind);
  form.set("photo", photo, "photo.jpg");
  return (await post("/api/bar/scan", form)) as ScanResult;
}

export async function saveBottleFromPhoto(fields: Record<string, string>, photo: Blob | null): Promise<void> {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  if (photo) form.set("photo", photo, "photo.jpg");
  await post("/api/bar/bottle", form);
}

export const photoSrc = (key: string, size: "full" | "sq" | "th") => `/photos/${key}-${size}.webp`;

/** Adds one photo to "Our Story": building the bar (progress) or the finished bar. */
export async function uploadStoryPhoto(photo: Blob, stage: "progress" | "finished"): Promise<void> {
  const form = new FormData();
  form.set("stage", stage);
  form.set("photo", photo, "photo.jpg");
  await post("/api/story/photo", form);
}
