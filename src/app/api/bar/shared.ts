import { MAX_UPLOAD_BYTES } from "@/server/photos";

export const json = (body: unknown, status = 200) => Response.json(body, { status });

/** Only accept posts from the app's own pages (a simple cross-site request check). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers may omit it
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}

/** The uploaded photo as bytes, or an error message for the person. */
export async function photoFrom(form: FormData): Promise<Buffer | string> {
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return "No photo came through. Try again.";
  if (file.size > MAX_UPLOAD_BYTES) return "That photo is too large.";
  return Buffer.from(await file.arrayBuffer());
}

export const toId = (v: FormDataEntryValue | null): number | null => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
