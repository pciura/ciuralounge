"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { StarInput } from "@/components/star-input";
import { Stars } from "@/components/stars";
import { shortDate } from "@/lib/prep-scale";
import type { Average, Tasting } from "@/server/tastings";
import { Avatar } from "../../who/who-picker";
import { field } from "../../bar/add-bottle";
import { rateTastingForm, removeTasting } from "../actions";

/** Who made the drink, who rated it and what they said, plus each person's average. */
export function TastingLog({ recipeId, log, avgs, me, fresh = null }: { recipeId: number; log: Tasting[]; avgs: Average[]; me: number | null; fresh?: number | null }) {
  return (
    <section id="tasting-log" aria-label="Tasting log" className="flex scroll-mt-4 flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="eyebrow">Tasting log</h2>
        <Link href={`/recipes/${recipeId}/rate`} className="flex h-9 items-center gap-1 text-[15px] font-semibold text-lounge-gold">
          <Icon name="plus" size={16} />
          Log One
        </Link>
      </div>
      {avgs.length ? (
        <div className="grid grid-cols-2 gap-2">
          {avgs.map((a) => (
            <div key={a.person.id} className="flex min-w-0 items-center gap-2.5 rounded-[14px] border border-lounge-line bg-lounge-surface px-3 py-2.5">
              <Avatar person={a.person} size={30} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[13px] text-lounge-muted">
                  {a.person.name} · {a.count === 1 ? "1 rating" : `${a.count} ratings`}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-[16px] font-bold text-lounge-text tabular-nums">{(Math.round(a.stars * 10) / 10).toFixed(1)}</span>
                  <Stars value={a.stars} size={12} />
                </span>
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {log.length ? (
        <ul className="flex flex-col gap-2.5">
          {log.map((t) => (
            <Entry key={t.id} t={t} me={me} fresh={t.id === fresh} />
          ))}
        </ul>
      ) : (
        <p className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] leading-relaxed text-lounge-muted">
          Nothing logged yet. After you make it, tap &ldquo;Mark as Made&rdquo; in Make It mode, or &ldquo;Log One&rdquo; here.
        </p>
      )}
    </section>
  );
}

function Entry({ t, me, fresh = false }: { t: Tasting; me: number | null; fresh?: boolean }) {
  const router = useRouter();
  const mine = t.ratings.find((r) => r.person.id === me);
  // Just marked as made in Make It: stars are offered straight away (optional).
  const [editing, setEditing] = useState(fresh && !mine);
  const [stars, setStars] = useState(mine?.stars ?? 0);
  const [note, setNote] = useState(mine?.note ?? "");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <li className={`flex flex-col gap-3 rounded-[14px] border bg-lounge-surface p-3.5 ${fresh ? "border-lounge-gold" : "border-lounge-line"}`}>
      {fresh ? (
        <p className="flex items-center gap-1.5 text-[14px] font-semibold text-lounge-gold">
          <Icon name="check" size={16} />
          Marked as made. Stars are optional.
        </p>
      ) : null}
      <div className="flex items-center gap-2.5">
        <Avatar person={t.madeBy} size={28} />
        <p className="min-w-0 flex-1 truncate text-[15px] text-lounge-text">
          <span className="font-semibold">{t.madeBy.name}</span> made it
        </p>
        <span className="flex-none text-[13px] text-lounge-muted">{shortDate(t.madeOn)}</span>
      </div>
      {t.notes ? <p className="text-[15px] leading-snug text-lounge-muted">{t.notes}</p> : null}
      {t.ratings.map((r) => (
        <div key={r.person.id} className="flex flex-col gap-1 border-t border-lounge-line pt-2.5">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[14px] font-semibold" style={{ color: r.person.color }}>
              {r.person.name}
            </span>
            <Stars value={r.stars} />
          </div>
          {r.note ? <p className="text-[15px] leading-snug text-lounge-text">{r.note}</p> : null}
        </div>
      ))}

      {editing ? (
        <div className="flex flex-col gap-2.5 border-t border-lounge-line pt-3">
          <StarInput value={stars} onChange={setStars} size={32} />
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder="Your note (optional)" aria-label="Your note" className={`${field} h-auto py-2.5 leading-snug`} />
          {error ? <p role="alert" className="text-[14px] text-lounge-amber">{error}</p> : null}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditing(false)} className="h-11 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted">
              {fresh ? "Skip" : "Cancel"}
            </button>
            <button
              type="button"
              disabled={pending || !stars}
              onClick={() =>
                start(async () => {
                  const res = await rateTastingForm(t.id, stars, note);
                  if (res?.error) setError(res.error);
                  else {
                    setEditing(false);
                    router.refresh();
                  }
                })
              }
              className="h-11 rounded-full bg-lounge-gold text-[15px] font-bold text-lounge-bg disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : confirm ? (
        <div className="flex flex-col gap-2 border-t border-lounge-line pt-3">
          <p className="text-[15px] text-lounge-text">Remove this entry and its ratings?</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setConfirm(false)} className="h-11 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted">
              Keep it
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await removeTasting(t.id);
                  router.refresh();
                })
              }
              className="h-11 rounded-full bg-lounge-amber text-[15px] font-bold text-lounge-bg"
            >
              Remove
            </button>
          </div>
        </div>
      ) : me ? (
        <div className="flex items-center justify-between border-t border-lounge-line pt-2">
          <button type="button" onClick={() => setEditing(true)} className="flex h-9 items-center gap-1.5 text-[15px] font-semibold text-lounge-gold">
            <Icon name="star" size={16} />
            {mine ? "Change My Rating" : "Add My Rating"}
          </button>
          <button type="button" onClick={() => setConfirm(true)} aria-label="Remove this entry" className="-mr-1.5 flex size-9 items-center justify-center text-lounge-muted">
            <Icon name="trash" size={18} />
          </button>
        </div>
      ) : null}
    </li>
  );
}
