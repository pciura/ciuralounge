"use client";

import { useState, useTransition } from "react";
import { madeBatch, usedUp } from "../../actions";

/** "We made a batch today" (dates it, puts it in stock) and "Used it up" (clears it). */
export function MadeBatch({ slug, makes, hasBatch }: { slug: string; makes: string | null; hasBatch: boolean }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const localToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  return (
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => madeBatch(slug, localToday()))}
        className="h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg disabled:opacity-60"
      >
        {pending ? "Saving…" : hasBatch ? "We made a fresh batch today" : "We made a batch today"}
      </button>
      {hasBatch ? (
        confirm ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => {
                await usedUp(slug);
                setConfirm(false);
              })}
              className="h-12 rounded-full bg-lounge-amber text-[15px] font-bold text-lounge-bg"
            >
              Yes, it&apos;s gone
            </button>
            <button
              type="button"
              onClick={() => setConfirm(false)}
              className="h-12 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted"
            >
              Keep it
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirm(true)}
            className="h-12 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted"
          >
            Used it up
          </button>
        )
      ) : null}
      {makes ? (
        <p className="text-center text-[13px] text-balance text-lounge-muted">
          Making a batch marks {makes} as in stock in the bar{hasBatch ? "; using it up marks it out" : ""}.
        </p>
      ) : null}
    </div>
  );
}
