"use client";

import Link from "next/link";
import { useState } from "react";
import { PhotoViewer } from "@/components/photo-viewer";
import { photoSrc } from "@/lib/photo-upload";

type Shot = { id: number; name: string; photo: string };

/** Square tiles, three across. Tap one for the full photo, with the drink's name and recipe; swipe to the next. */
export function GalleryGrid({ shots }: { shots: Shot[] }) {
  const [at, setAt] = useState<number | null>(null);
  const open = at == null ? null : (shots[at] ?? null);
  const step = (by: number) => setAt((i) => (i == null ? i : (i + by + shots.length) % shots.length));
  return (
    <>
      <ul className="grid grid-cols-3 gap-1.5">
        {shots.map((s, i) => (
          <li key={s.id}>
            <button type="button" onClick={() => setAt(i)} aria-label={s.name} className="block aspect-square w-full overflow-hidden rounded-[8px] bg-lounge-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- 600 px square WebP */}
              <img src={photoSrc(s.photo, "sq")} alt="" width={600} height={600} loading="lazy" className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {open ? (
        <PhotoViewer
          src={photoSrc(open.photo, "full")}
          alt={`Photo of ${open.name}`}
          caption={shots.length > 1 ? `${open.name} · ${at! + 1} of ${shots.length}` : open.name}
          onClose={() => setAt(null)}
          onPrev={shots.length > 1 ? () => step(-1) : undefined}
          onNext={shots.length > 1 ? () => step(1) : undefined}
          actions={
            <Link href={`/recipes/${open.id}`} className="flex h-10 flex-none items-center rounded-full bg-lounge-gold px-4 text-[14px] font-bold text-lounge-bg">
              Recipe
            </Link>
          }
        />
      ) : null}
    </>
  );
}
