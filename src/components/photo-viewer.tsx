"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** How far (px) a finger must travel sideways to count as a swipe. */
export const SWIPE_PX = 50;

/** Which way a finger movement goes: a swipe left (next), right (previous), or neither (a tap, or mostly up/down). */
export function swipeDirection(dx: number, dy: number): "next" | "prev" | null {
  if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return null;
  return dx < 0 ? "next" : "prev";
}

/**
 * Full-screen photo. Tap the photo (or press Escape) to close.
 * With onPrev/onNext: swipe left or right (or the arrow keys) to move between photos.
 */
export function PhotoViewer({
  src,
  alt,
  caption,
  onClose,
  actions,
  onPrev,
  onNext,
}: {
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
  actions?: ReactNode;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  const [drag, setDrag] = useState(0);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onPrev?.();
      else if (e.key === "ArrowRight") onNext?.();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", key);
    };
  }, [onClose, onPrev, onNext]);

  const swipes = Boolean(onPrev || onNext);
  const down = (e: PointerEvent) => {
    if (!swipes || start.current) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    moved.current = false;
  };
  const move = (e: PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 8) moved.current = true;
    if (Math.abs(dx) > Math.abs(e.clientY - s.y)) setDrag(dx);
  };
  const up = (e: PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    start.current = null;
    setDrag(0);
    const dir = swipeDirection(e.clientX - s.x, e.clientY - s.y);
    if (dir === "next") onNext?.();
    else if (dir === "prev") onPrev?.();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-50 flex flex-col bg-black"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <button
        type="button"
        onClick={() => {
          // A swipe isn't a tap: only a tap closes.
          if (moved.current) moved.current = false;
          else onClose();
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
        aria-label="Close photo"
        className={`relative min-h-0 flex-1 overflow-hidden ${swipes ? "touch-pan-y" : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- photos are already resized WebP */}
        <img
          key={src}
          src={src}
          alt={alt}
          draggable={false}
          className={`absolute inset-0 size-full object-contain select-none ${drag ? "" : "transition-transform duration-200"}`}
          style={drag ? { transform: `translateX(${drag}px)`, opacity: Math.max(0.4, 1 - Math.abs(drag) / 600) } : undefined}
        />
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
