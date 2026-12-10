"use client";

import { useOptimistic, useTransition } from "react";
import { Icon } from "@/components/icons";
import { toggleFavorite } from "../actions";

export function FavoriteButton({ id, favorite }: { id: number; favorite: boolean }) {
  const [, start] = useTransition();
  const [on, set] = useOptimistic(favorite);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Remove from favorites" : "Add to favorites"}
      onClick={() =>
        start(async () => {
          set(!on);
          await toggleFavorite(id, !on);
        })
      }
      className={`absolute top-2.5 right-2.5 flex size-11 items-center justify-center rounded-full border bg-lounge-bg/80 backdrop-blur ${
        on ? "border-lounge-gold text-lounge-gold" : "border-lounge-line text-lounge-muted"
      }`}
    >
      <Icon name="star" size={22} filled={on} />
    </button>
  );
}
