"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Full-screen photo. Tap the photo (or press Escape) to close. */
export function PhotoViewer({
  src,
  alt,
  caption,
  onClose,
  actions,
}: {
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
  actions?: ReactNode;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-50 flex flex-col bg-black"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <button type="button" onClick={onClose} aria-label="Close photo" className="relative min-h-0 flex-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- photos are already resized WebP */}
        <img src={src} alt={alt} className="absolute inset-0 size-full object-contain" />
      </button>
      {caption || actions ? (
        <div className="flex flex-none flex-col gap-3 px-5 py-4">
          {caption ? <p className="truncate text-center text-[15px] font-semibold text-lounge-text">{caption}</p> : null}
          {actions ? <div className="flex items-center justify-center gap-2.5">{actions}</div> : null}
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
