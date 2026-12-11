import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** Every .tsx file under src. */
function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

describe("text boxes on the iPhone", () => {
  // iPhone zooms the whole page in when you tap a text box smaller than 16 px, and it stays zoomed (looks too big, scrolls sideways).
  it("are never smaller than 16 px", () => {
    const bad: string[] = [];
    for (const f of files(path.join(__dirname, "..", "src"))) {
      const src = fs.readFileSync(f, "utf8");
      for (const m of src.matchAll(/<(input|textarea|select)\b[\s\S]*?(?<!=)>/g)) {
        const tag = m[0];
        if (/type="(checkbox|radio|file|hidden)"/.test(tag)) continue;
        const size = /\btext-\[(\d+)px\]/.exec(tag);
        if (size && Number(size[1]) < 16) bad.push(`${path.relative(process.cwd(), f)}: <${m[1]}> ${size[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
