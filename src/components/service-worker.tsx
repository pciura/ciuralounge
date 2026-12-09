"use client";

import { useEffect } from "react";

/** Registers the service worker that keeps the app shell, fonts and icons on the phone. */
export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
