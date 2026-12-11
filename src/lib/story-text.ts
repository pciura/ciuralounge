/** Shared by the server and the phone: the shape of "Our Story" and how its links are written. */
export type StoryStage = "progress" | "finished";
export type Story = { body: string; about: string; fact: string; ps: string };
/** How a photo sits in the carousel: a crop (fractions of the photo), the whole photo, or null (centred). */
export type Framing = { x: number; y: number; w: number; h: number } | { whole: true } | null;
export type StoryPhoto = { id: number; photo: string; stage: StoryStage; framing: Framing };

/** The carousel's shape (width / height). */
export const STORY_ASPECT = 16 / 9;

/** Reads a saved or sent framing; anything odd gives null. */
export function parseFraming(raw: unknown): Framing {
  if (typeof raw !== "string" || raw.length > 200) return null;
  try {
    const c = JSON.parse(raw) as Record<string, unknown>;
    if (c?.whole === true) return { whole: true };
    const x = Number(c.x), y = Number(c.y), w = Number(c.w), h = Number(c.h);
    if (![x, y, w, h].every(Number.isFinite)) return null;
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1.001 || y + h > 1.001) return null;
    return { x, y, w, h };
  } catch {
    return null;
  }
}

/** A piece of story text: plain words, or a link written [words](http://address). Only http(s) links count. */
export type StoryPart = { text: string; href?: string };
export function storyParts(text: string): StoryPart[] {
  const parts: StoryPart[] = [];
  const re = /\[([^\]\n]{1,80})\]\((https?:\/\/[^\s)]{1,200})\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ text: m[1] ?? "", href: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
