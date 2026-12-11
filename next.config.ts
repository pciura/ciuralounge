import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image.
  output: "standalone",
  poweredByHeader: false,
  // Stamped into both the server and the phone's copy of the app, so an open app can tell it's out of date.
  env: { BUILD_STAMP: Date.now().toString(36) },
  agentRules: false,
  // better-sqlite3 is a native module: load it from node_modules at runtime.
  serverExternalPackages: ["better-sqlite3"],
  async headers() {
    return [
      // Phones must always fetch the newest service worker.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      {
        source: "/:dir(icons|brand)/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
};

export default nextConfig;
