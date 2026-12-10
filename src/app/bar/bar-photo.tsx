"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { PhotoCrop } from "@/components/photo-crop";
import { PhotoViewer } from "@/components/photo-viewer";
import { photoSrc, recropDrinkPhoto, removeBarPhoto, shrinkPhoto, uploadBarPhoto, type BarPhotoKind, type Crop } from "@/lib/photo-upload";

const pill =
  "flex h-10 flex-none items-center gap-1.5 rounded-full border border-lounge-line px-4 text-[14px] font-semibold text-lounge-text";

/**
 * The photo of one bottle or glass: take one, view it full screen, replace or remove it.
 * `render` draws the trigger (a thumbnail, or a corner button on a glass tile).
 */
export function useBarPhoto(kind: BarPhotoKind, id: number, name: string, photo: string | null, crop?: Crop | null) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Drinks only: a new photo waiting to be framed, or the current one being re-framed. */
  const [framing, setFraming] = useState<{ src: string; blob: Blob | null; initial?: Crop | null } | null>(null);

  const pick = () => input.current?.click();
  /** Choose an existing photo from the phone's library instead of the camera. */
  const pickLibrary = () => library.current?.click();
  const save = async (blob: Blob | null, crop?: Crop) => {
    setBusy(true);
    setError(null);
    try {
      if (blob) await uploadBarPhoto(kind, id, blob, crop);
      else if (crop) await recropDrinkPhoto(id, crop);
      setOpen(false);
      endFraming();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };
  const endFraming = () =>
    setFraming((f) => {
      if (f?.blob) URL.revokeObjectURL(f.src);
      return null;
    });
  const onFile = async (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (library.current) library.current.value = "";
    if (!file) return;
    if (kind !== "drink") {
      setBusy(true);
      return save(await shrinkPhoto(file));
    }
    setError(null);
    const blob = await shrinkPhoto(file);
    setFraming({ src: URL.createObjectURL(blob), blob });
  };
  /** Drinks only: move and zoom the square of the current photo. */
  const adjust = () => {
    if (!photo) return;
    setError(null);
    setFraming({ src: photoSrc(photo, "full"), blob: null, initial: crop });
  };
  const remove = async () => {
    setBusy(true);
    try {
      await removeBarPhoto(kind, id);
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't remove it.");
    } finally {
      setBusy(false);
    }
  };

  const fileInput = (
    <>
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      <input ref={library} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </>
  );

  const viewer = framing ? (
    <PhotoCrop src={framing.src} initial={framing.initial} busy={busy} error={error} onCancel={endFraming} onDone={(crop) => save(framing.blob, crop)} />
  ) : open && photo ? (
      <PhotoViewer
        src={photoSrc(photo, "full")}
        alt={`Photo of ${name}`}
        caption={error ?? name}
        onClose={() => setOpen(false)}
        actions={
          <>
            <button type="button" onClick={remove} disabled={busy} aria-label="Remove photo" className={`${pill} px-3`}>
              <Icon name="trash" size={18} />
            </button>
            <button type="button" onClick={pickLibrary} disabled={busy} className={pill}>
              <Icon name="gallery" size={18} />
              Photos
            </button>
            <button type="button" onClick={pick} disabled={busy} className={pill}>
              <Icon name="camera" size={18} />
              {busy ? "Saving…" : "Camera"}
            </button>
          </>
        }
      />
    ) : null;

  /** Tap: view the photo if there is one, otherwise take one. */
  const activate = () => (photo ? setOpen(true) : pick());

  return { activate, adjust, pick, pickLibrary, busy, error, fileInput, viewer };
}

/** Small square photo of a bottle, or a dashed camera box when there's none. */
export function Thumb({ photo, size = 44, busy = false, badge }: { photo: string | null; size?: number; busy?: boolean; badge?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={`relative flex flex-none items-center justify-center rounded-[10px] ${
        photo ? "bg-lounge-bg" : "border border-dashed border-lounge-line text-lounge-muted/80"
      } ${busy ? "animate-pulse" : ""}`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- 200 px WebP thumbnail
        <img src={photoSrc(photo, "th")} alt="" width={size} height={size} loading="lazy" className="size-full rounded-[10px] object-cover" />
      ) : (
        <Icon name="camera" size={20} />
      )}
      {badge && badge > 1 ? (
        <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-lounge-gold px-1 text-[11px] font-bold text-lounge-bg">
          {badge}
        </span>
      ) : null}
    </span>
  );
}
