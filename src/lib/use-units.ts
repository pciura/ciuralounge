"use client";

import { useSyncExternalStore } from "react";
import type { Units } from "./drink";

const KEY = "lounge.units";
const listeners = new Set<() => void>();

function read(): Units {
  try {
    return localStorage.getItem(KEY) === "ml" ? "ml" : "oz";
  } catch {
    return "oz";
  }
}

/** oz or ml, remembered on this phone. */
export function useUnits(): [Units, (u: Units) => void] {
  const units = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "oz" as Units,
  );
  const set = (u: Units) => {
    try {
      localStorage.setItem(KEY, u);
    } catch {
      /* private mode: keep it for this visit only */
    }
    listeners.forEach((l) => l());
  };
  return [units, set];
}

export const SERVINGS = [1, 2, 4, 8] as const;
