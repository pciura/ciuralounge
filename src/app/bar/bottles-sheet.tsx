"use client";

import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { finishedBottle, toggleBottleLow } from "./actions";
import { Sheet } from "./add-by-photo";
import { Thumb, useBarPhoto } from "./bar-photo";
import type { Bottle, Item } from "./bottles";

/** Every bottle we have of one kind: photo, Low, Finished, and "add another". */
export function BottlesSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const add = useBarPhoto("ingredient", item.id, item.name, null);
  useEffect(() => {
    if (item.bottles.length === 0) onClose();
  }, [item.bottles.length, onClose]);

  return (
    <Sheet title={item.name} onClose={onClose}>
      <ul className="flex flex-col gap-2.5">
        {item.bottles.map((b, n) => (
          <BottleCard key={b.id} bottle={b} label={b.brand || `Bottle ${n + 1}`} />
        ))}
      </ul>
      <button
        type="button"
        onClick={add.activate}
        disabled={add.busy}
        className="flex h-12 items-center justify-center gap-2 rounded-full border border-lounge-gold text-[16px] font-semibold text-lounge-gold disabled:opacity-60"
      >
        <Icon name="camera" size={20} />
        {add.busy ? "Saving…" : "Add another bottle"}
      </button>
      {add.fileInput}
      {add.error ? <p role="alert" className="text-[14px] text-lounge-amber">{add.error}</p> : null}
    </Sheet>
  );
}

function BottleCard({ bottle: b, label }: { bottle: Bottle; label: string }) {
  const photo = useBarPhoto("bottle", b.id, label, b.photo);
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  return (
    <li className={`flex items-center gap-3 rounded-[14px] border border-lounge-line bg-lounge-bg p-2.5 ${pending ? "opacity-60" : ""}`}>
      <button type="button" onClick={photo.activate} aria-label={b.photo ? `View photo of ${label}` : `Take a photo of ${label}`} className="flex-none">
        <Thumb photo={b.photo} size={56} busy={photo.busy} />
      </button>
      {photo.fileInput}
      {photo.viewer}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate text-[16px] font-semibold text-lounge-text">{label}</span>
        <div className="flex gap-2">
          {confirm ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => start(() => finishedBottle(b.id))}
                className="flex h-8 items-center rounded-full bg-lounge-amber px-3 text-[13px] font-bold text-lounge-bg"
              >
                Yes, it&apos;s finished
              </button>
              <button
                type="button"
                onClick={() => setConfirm(false)}
                className="flex h-8 items-center rounded-full border border-lounge-line px-3 text-[13px] font-semibold text-lounge-muted"
              >
                Keep
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-pressed={b.low}
                disabled={pending}
                onClick={() => start(() => toggleBottleLow(b.id, !b.low))}
                className={`flex h-8 items-center rounded-full px-3 text-[12px] font-bold tracking-[0.06em] uppercase ${
                  b.low ? "bg-lounge-amber text-lounge-bg" : "border border-lounge-line text-lounge-muted"
                }`}
              >
                Low
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirm(true)}
                className="flex h-8 items-center rounded-full border border-lounge-line px-3 text-[13px] font-semibold text-lounge-muted"
              >
                Finished
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
