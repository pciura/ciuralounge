/** Shared by the server and the phone: the shape of "Our Story" and how its links are written. */
export type StoryStage = "progress" | "finished";
export type Story = { body: string; about: string; fact: string; ps: string };
export type StoryPhoto = { id: number; photo: string; stage: StoryStage };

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
