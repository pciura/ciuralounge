"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { StarInput } from "@/components/star-input";
import type { Person } from "@/server/people";
import { Avatar } from "../../../who/who-picker";
import { field } from "../../../bar/add-bottle";
import { logTastingForm } from "../../actions";

const localToday = () => new Date().toLocaleDateString("en-CA");

/** Stars and a note for the drink just made, signed by whoever's mixing; pick who made it. */
export function RateForm({ recipeId, people, me, startNote }: { recipeId: number; people: Person[]; me: number | null; startNote: string }) {
  const [stars, setStars] = useState(0);
  const [madeBy, setMadeBy] = useState<number>(me ?? people[0]!.id);
  const [note, setNote] = useState(startNote);
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const save = (withStars: boolean) =>
    start(async () => {
      setError(null);
      const res = await logTastingForm({ recipeId, madeBy, madeOn: localToday(), stars: withStars ? stars : null, note });
      if (res?.error) setError(res.error);
    });

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
        <h2 className="eyebrow">Your stars</h2>
        <StarInput value={stars} onChange={setStars} />
      </section>

      <section className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
        <h2 className="eyebrow">Who made it?</h2>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Who made it">
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={madeBy === p.id}
              onClick={() => setMadeBy(p.id)}
              className={`flex h-12 min-w-0 items-center justify-center gap-2 rounded-full border text-[16px] font-semibold ${
                madeBy === p.id ? "border-lounge-gold text-lounge-text" : "border-lounge-line text-lounge-muted"
              }`}
            >
              <Avatar person={p} size={26} />
              <span className="truncate">{p.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
        <h2 className="eyebrow">Tasting note</h2>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="What did you think? Too sweet, perfect, try more lime…"
          aria-label="Tasting note"
          className={`${field} h-auto py-2.5 leading-snug`}
        />
      </section>

      {error ? (
        <p role="alert" className="rounded-[10px] border border-lounge-amber px-3.5 py-2.5 text-[15px] text-lounge-amber">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        disabled={saving || stars === 0}
        onClick={() => save(true)}
        className="h-[52px] rounded-full bg-lounge-gold font-display text-[17px] font-semibold text-lounge-bg disabled:opacity-50"
      >
        {saving ? "Saving…" : stars ? "Save to the log" : "Tap the stars first"}
      </button>
      <div className="grid grid-cols-2 gap-2.5">
        <Link href={`/recipes/${recipeId}`} className="flex h-11 items-center justify-center rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted">
          Not now
        </Link>
        <button type="button" disabled={saving} onClick={() => save(false)} className="h-11 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted">
          Log, no stars
        </button>
      </div>
    </div>
  );
}
