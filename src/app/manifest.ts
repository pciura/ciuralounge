import type { MetadataRoute } from "next";
import { APP_NAME, APP_SHORT_NAME, BRAND } from "@/lib/brand";

/** Lets the app be added to the home screen and open full-screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: APP_NAME,
    short_name: APP_SHORT_NAME,
    description: "Our cocktail recipes, our bar, and what we can make tonight.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND.background,
    theme_color: BRAND.background,
    // Artwork: assets/brand/icon.svg (master). Rebuild PNGs with `pnpm icons`.
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
