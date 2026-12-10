"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { PhotoViewer } from "@/components/photo-viewer";
import { photoSrc } from "@/lib/photo-upload";
import { toggleLow, toggleStock } from "./actions";
import { Thumb, useBarPhoto } from "./bar-photo";
import { BottlesSheet } from "./bottles-sheet";

export type Bottle = { id: number; brand: string | null; photo: string | null; low: boolean };
export type Item = {
  id: number;
  name: string;
  abv: number;
  inStock: boolean;
  low: boolean;
  bottles: Bottle[];
};
type Group = { category: string; label: string; items: Item[] };
type Change = { id: number; inStock?: boolean; low?: boolean };

const detail = (i: Item) => {
  const abv = i.abv > 0 ? `${i.abv}%` : null;
  if (i.bottles.length > 1) {
    const brands = i.bottles.map((b) => b.brand).filter(Boolean);
    return `${i.bottles.length} bottles${brands.length ? ` · ${brands.join(", ")}` : ""}`;
  }
  const brand = i.bottles[0]?.brand;
  if (brand) return [brand, abv].filter(Boolean).join(" · ");
  return abv ? `${abv} ABV` : "";
};

/**
 * Bottles by category. Tap a row to mark it in or out; "Low" flags it as running low.
 * Once we have photographed bottles of a kind, the row opens them instead (each tracked separately).
 */
export function Bottles({ groups }: { groups: Group[] }) {
  const [, start] = useTransition();
  const [openId, setOpenId] = useState<number | null>(null);
  const [view, apply] = useOptimistic(groups, (gs: Group[], c: Change) =>
    gs.map((g) => ({
      ...g,
      items: g.items.map((i) => {
        if (i.id !== c.id) return i;
        const next = { ...i, ...c };
        if (c.inStock === false) next.low = false;
        if (c.low === true) next.inStock = true;
        return next;
      }),
    })),
  );
  const change = (c: Change, run: () => Promise<void>) =>
    start(async () => {
      apply(c);
      await run();
    });
  const open = openId != null ? groups.flatMap((g) => g.items).find((i) => i.id === openId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      {view.map((g) => {
        const have = g.items.filter((i) => i.inStock).length;
        return (
          <section key={g.category} className="flex flex-col gap-2.5" aria-label={g.label}>
            <div className="flex items-baseline justify-between">
              <h2 className="eyebrow">{g.label}</h2>
              <span className="text-[13px] text-lounge-muted">
                {have} of {g.items.length}
              </span>
            </div>
            <ul className="overflow-hidden rounded-[14px] border border-lounge-line bg-lounge-surface">
              {g.items.map((i) => (
                <Row key={i.id} item={i} onOpen={() => setOpenId(i.id)} change={change} />
              ))}
            </ul>
          </section>
        );
      })}
      {open ? <BottlesSheet item={open} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}

function Row({
  item: i,
  onOpen,
  change,
}: {
  item: Item;
  onOpen: () => void;
  change: (c: Change, run: () => Promise<void>) => void;
}) {
  const tracked = i.bottles.length > 0;
  // With no bottles yet, the camera adds the first one (with its photo).
  const camera = useBarPhoto("ingredient", i.id, i.name, null);
  const [viewing, setViewing] = useState(false);
  const first = i.bottles[0];
  const d = detail(i);
  const anyLow = tracked ? i.bottles.some((b) => b.low) : i.low;
  return (
    <li className="flex items-center border-b border-lounge-line last:border-b-0">
      <button
        type="button"
        aria-pressed={tracked ? undefined : i.inStock}
        aria-haspopup={tracked ? "dialog" : undefined}
        onClick={() => (tracked ? onOpen() : change({ id: i.id, inStock: !i.inStock }, () => toggleStock(i.id, !i.inStock)))}
        className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 py-2 pr-2 pl-4 text-left"
      >
        <span
          aria-hidden="true"
          className={`flex size-7 flex-none items-center justify-center rounded-full ${
            i.inStock ? "bg-lounge-gold text-lounge-bg" : "border-[1.5px] border-lounge-line"
          }`}
        >
          {i.inStock ? <Icon name="check" size={16} /> : null}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className={`truncate text-[16px] font-semibold ${i.inStock ? "text-lounge-text" : "text-lounge-muted"}`}>{i.name}</span>
          {d ? <span className="truncate text-[12px] text-lounge-muted">{d}</span> : null}
        </span>
      </button>
      <button
        type="button"
        onClick={first?.photo ? () => setViewing(true) : tracked ? onOpen : camera.activate}
        aria-label={first?.photo ? `Photo of our ${i.name}` : tracked ? `Our ${i.name} bottles` : `Take a photo of ${i.name}`}
        className="flex-none"
      >
        <Thumb photo={i.bottles[0]?.photo ?? null} busy={camera.busy} badge={i.bottles.length} />
      </button>
      {camera.fileInput}
      {viewing && first?.photo ? (
        <PhotoViewer
          src={photoSrc(first.photo, "full")}
          alt={`Photo of ${first.brand ?? i.name}`}
          caption={first.brand ?? i.name}
          onClose={() => setViewing(false)}
          actions={
            i.bottles.length > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setViewing(false);
                  onOpen();
                }}
                className="flex h-10 flex-none items-center rounded-full border border-lounge-line px-4 text-[14px] font-semibold whitespace-nowrap text-lounge-text"
              >
                All {i.bottles.length} Bottles
              </button>
            ) : undefined
          }
        />
      ) : null}
      <button
        type="button"
        aria-pressed={anyLow}
        aria-label={`${i.name} running low`}
        onClick={() =>
          i.bottles.length > 1 ? onOpen() : change({ id: i.id, low: !i.low }, () => toggleLow(i.id, !i.low))
        }
        className={`mr-3 ml-2.5 flex h-8 flex-none items-center rounded-full px-3 text-[12px] font-bold tracking-[0.06em] uppercase ${
          anyLow ? "bg-lounge-amber text-lounge-bg" : "border border-lounge-line text-lounge-muted"
        }`}
      >
        Low
      </button>
    </li>
  );
}
