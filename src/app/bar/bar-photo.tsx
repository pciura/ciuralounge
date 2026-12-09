"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { PhotoViewer } from "@/components/photo-viewer";
import { photoSrc, removeBarPhoto, shrinkPhoto, uploadBarPhoto, type BarPhotoKind } from "@/lib/photo-upload";

const pill =
  "flex h-10 flex-none items-center gap-1.5 rounded-full border border-lounge-line px-4 text-[14px] font-semibold text-lounge-text";

/**
 * The photo of one bottle or glass: take one, view it full screen, replace or remove it.
 * `render` draws the trigger (a thumbnail, or a corner button on a glass tile).
 */
export function useBarPhoto(kind: BarPhotoKind, id: number, name: string, photo: string | null) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = () => input.current?.click();
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await uploadBarPhoto(kind, id, await shrinkPhoto(file));
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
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
    <input
      ref={input}
      type="file"
      accept="image/*"
      capture="environment"
      className="hidden"
      onChange={(e) => onFile(e.target.files?.[0])}
    />
  );

  const viewer =
    open && photo ? (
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
            <button type="button" onClick={pick} disabled={busy} className={pill}>
              <Icon name="camera" size={18} />
              {busy ? "Saving…" : "New photo"}
            </button>
          </>
        }
      />
    ) : null;

  /** Tap: view the photo if there is one, otherwise take one. */
  const activate = () => (photo ? setOpen(true) : pick());

  return { activate, busy, error, fileInput, viewer };
}

/** 44 px thumbnail for a bottle row. */
export function BottleThumb({ id, name, photo }: { id: number; name: string; photo: string | null }) {
  const p = useBarPhoto("bottle", id, name, photo);
  return (
    <>
      <button
        type="button"
        onClick={p.activate}
        aria-label={photo ? `View photo of ${name}` : `Take a photo of ${name}`}
        className={`relative flex size-11 flex-none items-center justify-center overflow-hidden rounded-[10px] ${
          photo ? "bg-lounge-bg" : "border border-dashed border-lounge-line text-lounge-muted/80"
        } ${p.busy ? "animate-pulse" : ""}`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- 200 px WebP thumbnail
          <img src={photoSrc(photo, "th")} alt="" width={44} height={44} loading="lazy" className="size-full object-cover" />
        ) : (
          <Icon name="camera" size={20} />
        )}
      </button>
      {p.fileInput}
      {p.viewer}
    </>
  );
}
