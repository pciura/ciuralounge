"use client";

import { glassIcon, Icon } from "@/components/icons";
import { photoSrc, type Crop } from "@/lib/photo-upload";
import { useBarPhoto } from "../../bar/bar-photo";

const heroPill =
  "flex h-10 items-center gap-1.5 rounded-full border border-lounge-line bg-lounge-bg/80 px-3.5 text-[14px] font-semibold whitespace-nowrap text-lounge-text backdrop-blur";

/** The big picture at the top of a recipe: our photo of the drink, or its glass icon with a camera button. */
export function DrinkHero({
  id,
  name,
  photo,
  crop,
  glass,
  children,
}: {
  id: number;
  name: string;
  photo: string | null;
  crop?: Crop | null;
  glass: string | null;
  children?: React.ReactNode;
}) {
  const p = useBarPhoto("drink", id, name, photo, crop);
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
        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-2">
          <button type="button" onClick={p.pick} disabled={p.busy} className={heroPill}>
            <Icon name="camera" size={18} />
            {p.busy ? "Saving…" : "Take Photo"}
          </button>
          <button type="button" onClick={p.pickLibrary} disabled={p.busy} className={heroPill}>
            <Icon name="gallery" size={18} />
            From Photos
          </button>
        </div>
      ) : (
        <button type="button" onClick={p.adjust} disabled={p.busy} aria-label={`Move and zoom the photo of ${name}`} className={`absolute right-2.5 bottom-2.5 ${heroPill}`}>
          <Icon name="crop" size={18} />
          Adjust
        </button>
      )}
      {p.error && !photo ? <p className="absolute top-2.5 left-2.5 text-[13px] text-lounge-amber">{p.error}</p> : null}
      {children}
      {p.fileInput}
      {p.viewer}
    </div>
  );
}
