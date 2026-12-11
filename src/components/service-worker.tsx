"use client";

import { useEffect } from "react";

/**
 * Registers the service worker that keeps the app shell, fonts and icons on the phone.
 * Also: a home-screen app can sit open in the background for days. When it comes back to the
 * front, it asks the server which build is live and reloads itself if there's a newer one.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    let last = 0;
    const check = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 15_000) return;
      last = Date.now();
      fetch("/api/version", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((v: { build?: string } | null) => {
          if (v?.build && process.env.BUILD_STAMP && v.build !== process.env.BUILD_STAMP) window.location.reload();
        })
        .catch(() => {});
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);
  return null;
}
