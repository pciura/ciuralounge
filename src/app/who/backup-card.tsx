"use client";

import { useState, useTransition } from "react";
import { backupNow } from "./actions";

/** Last backup time and size, plus a button to back up right now. */
export function BackupCard({ when, size, places, failed }: { when: string | null; size: string | null; places: number; failed: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2.5">
      <p className={`text-[15px] leading-relaxed ${failed ? "text-lounge-amber" : "text-lounge-muted"}`}>
        {failed ? "The last backup didn't finish. " : ""}
        {when ? (
          <>
            Last backup <span className="text-lounge-text">{when}</span>
            {size ? `, ${size}` : ""}, kept in {places === 1 ? "1 place" : `${places} places`} for 14 nights.
          </>
        ) : (
          "No backup yet. One runs every night after 3 am."
        )}
      </p>
      {msg ? <p role="status" className="text-[14px] text-lounge-muted">{msg}</p> : null}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await backupNow();
            setMsg(res.ok ? "Backed up." : (res.error ?? "Something went wrong."));
          })
        }
        className="flex h-11 items-center justify-center rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-text disabled:opacity-60"
      >
        {pending ? "Backing up…" : "Back Up Now"}
      </button>
    </div>
  );
}
