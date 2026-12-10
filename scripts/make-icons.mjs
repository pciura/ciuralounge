// Renders the app icon (assets/brand/icon-glass.png: the glass with the ice ball,
// cut from our logo) to the PNG sizes phones need.
import sharp from "sharp";

const src = "assets/brand/icon-glass.png";
const out = [
  ["public/icons/icon-192.png", 192],
  ["public/icons/icon-512.png", 512],
  ["src/app/apple-icon.png", 180],
  // The classic fixed addresses some browsers (e.g. Firefox on iPhone) look for
  // instead of reading the page's apple-touch-icon link.
  ["public/apple-touch-icon.png", 180],
  ["public/apple-touch-icon-precomposed.png", 180],
  ["src/app/icon.png", 64],
];
for (const [file, size] of out) {
  await sharp(src).resize(size, size).png().toFile(file);
  console.log("wrote", file);
}
