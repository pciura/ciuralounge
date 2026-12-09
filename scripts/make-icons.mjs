// Renders the master icon (assets/brand/icon.svg) to the PNG sizes phones need.
import sharp from "sharp";
import fs from "node:fs";

const svg = fs.readFileSync("assets/brand/icon.svg");
const out = [
  ["public/icons/icon-192.png", 192],
  ["public/icons/icon-512.png", 512],
  ["src/app/apple-icon.png", 180],
  ["src/app/icon.png", 64],
];
for (const [file, size] of out) {
  await sharp(svg, { density: 300 }).resize(size, size).png().toFile(file);
  console.log("wrote", file);
}
