"use client";

import { useOptimistic, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons";
import { photoSrc } from "@/lib/photo-upload";
import { toggleGlass } from "./actions";
import { useBarPhoto } from "./bar-photo";

export type Glass = { id: number; name: string; icon: string; owned: boolean; photo: string | null };

const ICONS = new Set<string>([
  "rocks", "highball", "collins", "coupe", "martini", "nicknora", "margarita",
  "wine", "flute", "mug", "hurricane", "tiki",
]);

/** Tap a glass to mark that you own it. The corner button takes or shows its photo. */
export function Glassware({ glasses }: { glasses: Glass[] }) {
  const [, start] = useTransition();
  const [view, apply] = useOptimistic(glasses, (gs: Glass[], c: { id: number; owned: boolean }) =>
    gs.map((g) => (g.id === c.id ? { ...g, owned: c.owned } : g)),
  );
  return (
    <ul className="grid grid-cols-3 gap-2.5">
      {view.map((g) => (
        <GlassTile
          key={g.id}
          glass={g}
          onToggle={() =>
            start(async () => {
              apply({ id: g.id, owned: !g.owned });
              await toggleGlass(g.id, !g.owned);
            })
          }
        />
      ))}
    </ul>
  );
}

function GlassTile({ glass: g, onToggle }: { glass: Glass; onToggle: () => void }) {
  const p = useBarPhoto("glass", g.id, g.name, g.photo);
  return (
    <li className="relative">
      <button
        type="button"
        aria-pressed={g.owned}
        onClick={onToggle}
        className={`relative flex h-[104px] w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] border bg-lounge-surface px-1 ${
          g.owned ? "border-lounge-gold text-lounge-gold" : "border-lounge-line text-lounge-muted"
        }`}
      >
        {g.photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- 600 px WebP square */}
            <img src={photoSrc(g.photo, "sq")} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <span className="relative mt-auto mb-2.5 text-[14px] font-semibold whitespace-nowrap text-lounge-text">{g.name}</span>
          </>
        ) : (
          <>
            <Icon name={(ICONS.has(g.icon) ? g.icon : "rocks") as IconName} size={30} />
            <span className={`text-[14px] font-semibold whitespace-nowrap ${g.owned ? "text-lounge-text" : ""}`}>{g.name}</span>
          </>
        )}
        {g.owned ? (
          <span aria-hidden="true" className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-lounge-gold text-lounge-bg">
            <Icon name="check" size={13} />
          </span>
        ) : null}
      </button>
      <button
        type="button"
        onClick={p.activate}
        aria-label={g.photo ? `View photo of ${g.name}` : `Take a photo of ${g.name}`}
        className={`absolute top-1 left-1 flex size-9 items-center justify-center rounded-full ${
          g.photo ? "text-lounge-text" : "text-lounge-muted/80"
        } ${p.busy ? "animate-pulse" : ""}`}
      >
        <span className={`flex size-7 items-center justify-center rounded-full ${g.photo ? "bg-black/55" : ""}`}>
          <Icon name={g.photo ? "expand" : "camera"} size={16} />
        </span>
      </button>
      {p.fileInput}
      {p.viewer}
    </li>
  );
}
