"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Stars } from "@/components/stars";
import { photoSrc } from "@/lib/photo-upload";
import type { Guide, Tier } from "@/server/guide";
import { Sheet } from "../bar/add-by-photo";

const TIER_LABEL: Record<Tier, string> = { top: "Top Shelf", mid: "Mid Shelf", budget: "Budget" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** The "Buying Guide" pill on a Shopping row. Opens the quick sheet. */
export function GuideButton({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Buying guide for ${name}`}
        className="flex h-8 flex-none items-center rounded-full border border-lounge-gold px-3 text-[13px] font-bold whitespace-nowrap text-lounge-gold"
      >
        Buying Guide
      </button>
      {open ? <GuideSheet id={id} name={name} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

async function fetchGuide(id: number, refresh: boolean): Promise<Guide | { error: string }> {
  try {
    const res = await fetch(`/api/guide/${id}`, { method: refresh ? "POST" : "GET", cache: "no-store" });
    return (await res.json()) as Guide | { error: string };
  } catch {
    return { error: "The guide didn't load. Check the connection and try again." };
  }
}

function GuideSheet({ id, name, onClose }: { id: number; name: string; onClose: () => void }) {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  const show = (body: Guide | { error: string }) => {
    if ("error" in body) setError(body.error);
    else setGuide(body);
    setBusy(false);
  };
  const load = (refresh: boolean) => {
    setBusy(true);
    setError(null);
    void fetchGuide(id, refresh).then(show);
  };

  useEffect(() => {
    let live = true;
    void fetchGuide(id, false).then((body) => live && show(body));
    return () => {
      live = false;
    };
  }, [id]);

  return (
    <Sheet title={name} eyebrow="Buying Guide" onClose={onClose}>
      {busy && !guide ? (
        <p className="flex min-h-[120px] items-center justify-center gap-2 text-[15px] text-lounge-gold">
          <span className="animate-pulse">
            <Icon name="bottle" size={20} />
          </span>
          Asking the bartender…
        </p>
      ) : null}
      {error ? (
        <div className="flex flex-col items-start gap-3 rounded-[14px] border border-lounge-line p-4">
          <p className="text-[15px] text-lounge-muted">{error}</p>
          <button type="button" onClick={() => load(false)} className="h-10 rounded-full border border-lounge-gold px-4 text-[14px] font-bold text-lounge-gold">
            Try Again
          </button>
        </div>
      ) : null}
      {guide ? (
        <>
          <div className={`flex flex-col gap-2.5 ${busy ? "opacity-50" : ""}`}>
            {guide.picks.map((p) => (
              <PickCard key={p.tier} pick={p} best={p.tier === guide.best} />
            ))}
          </div>
          {guide.matters.length ? (
            <section className="flex flex-col gap-2.5">
              <h3 className="eyebrow">Where It Matters</h3>
              <ul className="overflow-hidden rounded-[14px] border border-lounge-line">
                {guide.matters.map((m) => (
                  <li key={m.recipeId} className="flex min-h-[52px] items-center gap-2.5 border-b border-lounge-line px-3.5 py-1.5 last:border-b-0">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-semibold text-lounge-text">{m.drink}</span>
                      <span className="truncate text-[13px] text-lounge-muted">{m.note}</span>
                    </span>
                    <span className={`flex-none text-[13px] font-bold whitespace-nowrap ${m.score === 2 ? "text-lounge-gold" : "text-lounge-muted"}`}>{m.verdict}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <p className="text-[12px] leading-snug text-lounge-muted">
            Prices are rough, for a 750 ml bottle, checked {monthYear(guide.asOf)}. Ratings are the guide&apos;s own.{" "}
            <button type="button" onClick={() => load(true)} disabled={busy} className="font-bold text-lounge-gold underline-offset-2 hover:underline">
              {busy ? "Refreshing…" : "Refresh"}
            </button>
          </p>
        </>
      ) : null}
    </Sheet>
  );
}

function PickCard({ pick, best }: { pick: Guide["picks"][number]; best: boolean }) {
  return (
    <div className={`flex items-center gap-3 rounded-[14px] border p-3 ${best ? "border-lounge-gold" : "border-lounge-line"} bg-lounge-bg`}>
      <Label photo={pick.photo} color={pick.labelColor} brand={pick.brand} />
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <div className="flex items-center gap-2">
          <span className="eyebrow whitespace-nowrap">{TIER_LABEL[pick.tier]}</span>
          {best ? (
            <span className="flex h-5 items-center rounded-full bg-lounge-gold px-2 text-[11px] font-bold whitespace-nowrap text-lounge-bg">Best for You</span>
          ) : null}
        </div>
        <span className="truncate font-display text-[17px] font-semibold text-lounge-text">{pick.brand}</span>
        <div className="flex items-center gap-2.5">
          <span className="text-[14px] font-bold whitespace-nowrap text-lounge-text">about ${pick.price}</span>
          <Stars value={pick.rating} size={13} />
          <span className="text-[13px] text-lounge-muted">{pick.rating}</span>
        </div>
        <span className="line-clamp-2 text-[13px] leading-snug text-lounge-muted">{pick.reason}</span>
      </div>
    </div>
  );
}

/** Our own bottle photo when we have that brand, else a drawn bottle in the label's colour. */
function Label({ photo, color, brand }: { photo: string | null; color: string; brand: string }) {
  if (photo)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- our own small WebP thumbnail
      <img src={photoSrc(photo, "th")} alt={`Our bottle of ${brand}`} className="h-[78px] w-[52px] flex-none rounded-[10px] object-cover" />
    );
  return (
    <span aria-hidden="true" className="flex h-[78px] w-[52px] flex-none items-end justify-center rounded-[10px] border border-lounge-line bg-lounge-surface pb-1">
      <svg width="26" height="56" viewBox="0 0 20 40">
        <path d="M8 1h4v8l3 4v26H5V13l3-4z" fill="none" stroke="currentColor" strokeWidth="1" className="text-lounge-gold" />
        <rect x="5.5" y="20" width="9" height="11" fill={color} opacity="0.85" />
      </svg>
    </span>
  );
}
