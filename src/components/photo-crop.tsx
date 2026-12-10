"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import type { Crop } from "@/lib/photo-upload";

const MAX_ZOOM = 4;
type View = { z: number; ox: number; oy: number };

/** Where the image sits in a square frame of `f` px, kept so the frame is always covered. */
export function clampView(v: View, nw: number, nh: number, f: number): View {
  const z = Math.min(MAX_ZOOM, Math.max(1, v.z));
  const s = (f / Math.min(nw, nh)) * z;
  const dw = nw * s;
  const dh = nh * s;
  const clamp = (o: number, d: number) => Math.min(0, Math.max(f - d, o));
  return { z, ox: clamp(v.ox, dw), oy: clamp(v.oy, dh) };
}

/** The crop the frame shows, as fractions of the image. */
export function viewToCrop(v: View, nw: number, nh: number, f: number): Crop {
  const s = (f / Math.min(nw, nh)) * v.z;
  const dw = nw * s;
  const dh = nh * s;
  const r = (n: number) => Math.round(n * 10000) / 10000 + 0;
  return { x: r(-v.ox / dw), y: r(-v.oy / dh), w: r(f / dw), h: r(f / dh) };
}

/** The view that shows a saved crop again (the reverse of viewToCrop). */
export function cropToView(c: Crop, nw: number, nh: number, f: number): View {
  const s0 = f / Math.min(nw, nh);
  const z = Math.min(MAX_ZOOM, Math.max(1, f / (Math.min(c.w * nw, c.h * nh) * s0)));
  const s = s0 * z;
  return clampView({ z, ox: -c.x * nw * s, oy: -c.y * nh * s }, nw, nh, f);
}

/** Full-screen "move and zoom" for a drink photo: drag to move, pinch or slide to zoom, then Use This. */
export function PhotoCrop({
  src,
  initial,
  busy = false,
  error,
  onCancel,
  onDone,
}: {
  src: string;
  /** Where the square was last time (when adjusting a saved photo). */
  initial?: Crop | null;
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onDone: (crop: Crop) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [f, setF] = useState(0);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [view, setView] = useState<View>({ z: 1, ox: 0, oy: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; z: number } | null>(null);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = frame.current;
    const ro = new ResizeObserver(() => setF(el?.clientWidth ?? 0));
    if (el) ro.observe(el);
    return () => {
      document.body.style.overflow = overflow;
      ro.disconnect();
    };
  }, []);

  const ready = nat && f > 0;
  const set = (next: View) => nat && f && setView(clampView(next, nat.w, nat.h, f));
  /** Zooms keeping the middle of the frame where it is. */
  const zoomTo = (z: number) => {
    if (!nat || !f) return;
    const s0 = f / Math.min(nat.w, nat.h);
    const old = s0 * view.z;
    const nz = Math.min(MAX_ZOOM, Math.max(1, z));
    const cx = (f / 2 - view.ox) / (nat.w * old);
    const cy = (f / 2 - view.oy) / (nat.h * old);
    set({ z: nz, ox: f / 2 - cx * nat.w * s0 * nz, oy: f / 2 - cy * nat.h * s0 * nz });
  };

  const down = (e: PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y), z: view.z };
    }
  };
  const move = (e: PointerEvent) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      zoomTo(pinch.current.z * (Math.hypot(a!.x - b!.x, a!.y - b!.y) / pinch.current.dist));
    } else if (pointers.current.size === 1) {
      set({ ...view, ox: view.ox + e.clientX - last.x, oy: view.oy + e.clientY - last.y });
    }
  };
  const up = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const s = nat && f ? (f / Math.min(nat.w, nat.h)) * view.z : 0;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Move and zoom the photo"
      className="fixed inset-0 z-[60] flex flex-col bg-black"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-5 px-5 py-4">
        <div className="flex flex-col items-center gap-1 text-center">
          <h2 className="font-display text-[20px] text-lounge-text">Move and Zoom</h2>
          <p className="text-[14px] text-lounge-muted">Drag the photo. Pinch or slide to zoom.</p>
        </div>
        <div
          ref={frame}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className="relative aspect-square w-full touch-none overflow-hidden rounded-[14px] border border-lounge-gold bg-lounge-surface select-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local photo being cropped */}
          <img
            src={src}
            alt="Your photo"
            draggable={false}
            onLoad={(e) => {
              const img = e.currentTarget;
              const n = { w: img.naturalWidth, h: img.naturalHeight };
              setNat(n);
              const fw = frame.current?.clientWidth ?? 0;
              if (fw) {
                const sc = fw / Math.min(n.w, n.h);
                setView(initial ? cropToView(initial, n.w, n.h, fw) : { z: 1, ox: (fw - n.w * sc) / 2, oy: (fw - n.h * sc) / 2 });
              }
            }}
            className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
            style={
              ready
                ? { width: nat.w * s, height: nat.h * s, transform: `translate(${view.ox}px, ${view.oy}px)` }
                : { opacity: 0 }
            }
          />
        </div>
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={view.z}
          onChange={(e) => zoomTo(Number(e.target.value))}
          aria-label="Zoom"
          className="w-full accent-lounge-gold"
        />
        {error ? <p className="text-center text-[14px] text-lounge-amber">{error}</p> : null}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className="h-12 rounded-full border border-lounge-line text-[16px] font-semibold text-lounge-text">
            Cancel
          </button>
          <button
            type="button"
            disabled={!ready || busy}
            onClick={() => nat && onDone(viewToCrop(view, nat.w, nat.h, f))}
            className="h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg disabled:opacity-60"
          >
            {busy ? "Saving…" : "Use This"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
