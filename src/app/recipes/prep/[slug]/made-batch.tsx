"use client";

import { useTransition } from "react";
import { madeBatch } from "../../actions";

/** "We made a batch today": dates the batch and puts it in stock on the Bar screen. */
export function MadeBatch({
  slug,
  makes,
  status,
  state,
}: {
  slug: string;
  makes: string | null;
  status: string | null;
  state: "ok" | "soon" | "old" | null;
}) {
  const [pending, start] = useTransition();
  const localToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  return (
    <div className="flex flex-col gap-2.5">
      {status ? (
        <p className={`text-center text-[14px] ${state === "old" || state === "soon" ? "text-lounge-amber" : "text-lounge-muted"}`}>
          {status}
          {state === "old" ? " · past its best" : ""}
        </p>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => madeBatch(slug, localToday()))}
        className="h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg disabled:opacity-60"
      >
        {pending ? "Saving…" : "We made a batch today"}
      </button>
      {makes ? <p className="text-center text-[13px] text-lounge-muted">This also marks {makes} as in stock in the bar.</p> : null}
    </div>
  );
}
