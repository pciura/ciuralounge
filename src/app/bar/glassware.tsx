"use client";

import { useOptimistic, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons";
import { toggleGlass } from "./actions";

export type Glass = { id: number; name: string; icon: string; owned: boolean };

const ICONS = new Set<string>([
  "rocks", "highball", "collins", "coupe", "martini", "nicknora", "margarita",
  "wine", "flute", "mug", "hurricane", "tiki",
]);

/** Tap a glass to mark that you own it. */
export function Glassware({ glasses }: { glasses: Glass[] }) {
  const [, start] = useTransition();
  const [view, apply] = useOptimistic(glasses, (gs: Glass[], c: { id: number; owned: boolean }) =>
    gs.map((g) => (g.id === c.id ? { ...g, owned: c.owned } : g)),
  );
  return (
    <ul className="grid grid-cols-3 gap-2.5">
      {view.map((g) => (
        <li key={g.id}>
          <button
            type="button"
            aria-pressed={g.owned}
            onClick={() =>
              start(async () => {
                apply({ id: g.id, owned: !g.owned });
                await toggleGlass(g.id, !g.owned);
              })
            }
            className={`relative flex h-[104px] w-full flex-col items-center justify-center gap-2 rounded-[14px] border bg-lounge-surface px-1 ${
              g.owned ? "border-lounge-gold text-lounge-gold" : "border-lounge-line text-lounge-muted"
            }`}
          >
            {g.owned ? (
              <span aria-hidden="true" className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-lounge-gold text-lounge-bg">
                <Icon name="check" size={13} />
              </span>
            ) : null}
            <Icon name={(ICONS.has(g.icon) ? g.icon : "rocks") as IconName} size={30} />
            <span className={`text-[14px] font-semibold whitespace-nowrap ${g.owned ? "text-lounge-text" : ""}`}>{g.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
