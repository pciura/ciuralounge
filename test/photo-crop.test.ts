import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { clampView, viewToCrop } from "@/components/photo-crop";
import { cropRect, parseCrop } from "@/server/photos";

describe("photo crop", () => {
  it("keeps the frame covered and reports the crop", () => {
    // 2000 x 1000 photo in a 300 px frame: at zoom 1 it is 600 x 300.
    expect(clampView({ z: 1, ox: 50, oy: 10 }, 2000, 1000, 300)).toEqual({ z: 1, ox: 0, oy: 0 });
    expect(clampView({ z: 1, ox: -999, oy: 0 }, 2000, 1000, 300).ox).toBe(-300);
    expect(viewToCrop({ z: 1, ox: -150, oy: 0 }, 2000, 1000, 300)).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 });
    expect(viewToCrop({ z: 2, ox: -300, oy: -150 }, 2000, 1000, 300)).toEqual({ x: 0.25, y: 0.25, w: 0.25, h: 0.5 });
  });

  it("reads only sensible crops and turns them into a square inside the photo", () => {
    expect(parseCrop('{"x":0.25,"y":0,"w":0.5,"h":1}')).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 });
    expect(parseCrop('{"x":-1,"y":0,"w":0.5,"h":1}')).toBeNull();
    expect(parseCrop("nope")).toBeNull();
    expect(parseCrop(null)).toBeNull();
    expect(cropRect(2000, 1000, { x: 0.25, y: 0, w: 0.5, h: 1 })).toEqual({ left: 500, top: 0, width: 1000, height: 1000 });
    expect(cropRect(2000, 1000, { x: 0.9, y: 0.5, w: 0.5, h: 1 })).toEqual({ left: 1000, top: 0, width: 1000, height: 1000 });
  });

  it("sharp can cut that square out", async () => {
    const img = await sharp({ create: { width: 200, height: 100, channels: 3, background: "#d1ae68" } }).png().toBuffer();
    const out = await sharp(img).extract(cropRect(200, 100, { x: 0.25, y: 0, w: 0.5, h: 1 })).toBuffer({ resolveWithObject: true });
    expect([out.info.width, out.info.height]).toEqual([100, 100]);
  });
});

describe("adjusting again", () => {
  it("starts where the crop was left", async () => {
    const { cropToView } = await import("@/components/photo-crop");
    const v = { z: 2, ox: -300, oy: -150 };
    const c = viewToCrop(v, 2000, 1000, 300);
    const back = cropToView(c, 2000, 1000, 300);
    expect(back.z).toBeCloseTo(2, 3);
    expect(back.ox).toBeCloseTo(-300, 0);
    expect(back.oy).toBeCloseTo(-150, 0);
  });
});

describe("swiping in the full-screen photo", () => {
  it("tells a swipe from a tap or a scroll", async () => {
    const { swipeDirection } = await import("@/components/photo-viewer");
    expect(swipeDirection(-120, 10)).toBe("next");
    expect(swipeDirection(90, -20)).toBe("prev");
    expect(swipeDirection(4, 2)).toBeNull();
    expect(swipeDirection(60, 140)).toBeNull();
  });
});
