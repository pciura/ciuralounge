"use client";

import { glassIcon, Icon } from "@/components/icons";
import { photoSrc } from "@/lib/photo-upload";
import { useBarPhoto } from "../../bar/bar-photo";

/** The big picture at the top of a recipe: our photo of the drink, or its glass icon with a camera button. */
export function DrinkHero({ id, name, photo, glass, children }: { id: number; name: string; photo: string | null; glass: string | null; children?: React.ReactNode }) {
  const p = useBarPhoto("drink", id, name, photo);
  return (
    <div className={`relative overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface ${photo ? "aspect-square" : "h-[188px]"}`}>
      <button
        type="button"
        onClick={p.activate}
        aria-label={photo ? `Photo of ${name}, full screen` : `Take a photo of ${name}`}
        className={`flex size-full items-center justify-center text-lounge-gold ${p.busy ? "animate-pulse" : ""}`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP
          <img src={photoSrc(photo, "sq")} alt={name} width={600} height={600} className="size-full object-cover" />
        ) : (
          <Icon name={glassIcon(glass)} size={84} />
        )}
      </button>
      {!photo ? (
        <button
          type="button"
          onClick={p.activate}
          className="absolute bottom-2.5 left-1/2 flex h-10 -translate-x-1/2 items-center gap-1.5 rounded-full border border-lounge-line bg-lounge-bg/80 px-4 text-[14px] font-semibold whitespace-nowrap text-lounge-text backdrop-blur"
        >
          <Icon name="camera" size={18} />
          {p.busy ? "Saving…" : "Add our photo"}
        </button>
      ) : null}
      {p.error && !photo ? <p className="absolute top-2.5 left-2.5 text-[13px] text-lounge-amber">{p.error}</p> : null}
      {children}
      {p.fileInput}
      {p.viewer}
    </div>
  );
}
