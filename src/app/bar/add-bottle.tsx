"use client";

import { useActionState, useRef, useEffect } from "react";
import { addBottle, type AddState } from "./actions";

export const CATEGORIES: [string, string][] = [
  ["spirit", "Spirit"],
  ["liqueur", "Liqueur"],
  ["wine", "Wine & vermouth"],
  ["bitters", "Bitters"],
  ["syrup", "Syrup"],
  ["juice", "Juice"],
  ["mixer", "Mixer"],
  ["garnish", "Garnish"],
  ["other", "Other"],
];

export const field =
  "h-12 w-full rounded-[10px] border border-lounge-line bg-lounge-bg px-3 text-[16px] text-lounge-text placeholder:text-lounge-muted/70 focus:border-lounge-gold focus:outline-none";

/** Add a bottle that isn't on the list yet. It's added as in stock. */
export function AddBottle() {
  const [state, action, pending] = useActionState<AddState, FormData>(addBottle, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.added) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <h2 className="eyebrow">Add a bottle</h2>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] text-lounge-muted">Name</span>
        <input name="name" required maxLength={60} autoComplete="off" placeholder="e.g. Mezcal" className={field} />
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
        <label className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[13px] text-lounge-muted">Category</span>
          <select name="category" defaultValue="spirit" className={field}>
            {CATEGORIES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] text-lounge-muted">ABV %</span>
          <input name="abv" inputMode="decimal" placeholder="40" className={field} />
        </label>
      </div>
      {state.error ? <p role="alert" className="text-[14px] text-lounge-amber">{state.error}</p> : null}
      {state.added ? <p role="status" className="text-[14px] text-lounge-muted">Added {state.added}.</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add to the bar"}
      </button>
    </form>
  );
}
