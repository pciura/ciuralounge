"use client";

import { useState, useTransition } from "react";
import { serveRequest } from "../../actions";

/** Finishes a requested drink: marks it made (it counts now) and goes back to Make Now. */
export function ServeIt({ requestId }: { requestId: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="relative w-[172px] flex-none">
      {error ? (
        <p role="alert" className="absolute right-0 bottom-[calc(100%+8px)] w-[240px] rounded-[10px] border border-lounge-line bg-lounge-surface px-3 py-2 text-right text-[13px] text-lounge-amber">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await serveRequest(requestId, new Date().toLocaleDateString("en-CA"));
            if (res?.error) setError(res.error);
          })
        }
        className="flex h-12 w-full items-center justify-center rounded-full bg-lounge-gold font-display text-[17px] font-semibold text-lounge-bg disabled:opacity-60"
      >
        {pending ? "…" : "Serve It"}
      </button>
    </div>
  );
}
