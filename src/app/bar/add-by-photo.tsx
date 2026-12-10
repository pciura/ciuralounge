"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import {
  saveBottleFromPhoto,
  scanPhoto,
  shrinkPhoto,
  uploadBarPhoto,
  type BarPhotoKind,
} from "@/lib/photo-upload";
import { CATEGORIES, field } from "./add-bottle";

type GlassOption = { id: number; name: string };

/** "Add a bottle by photo" / "Add a glass by photo": take a photo, check what was read, save. */
export function AddByPhoto({
  kind,
  readLabels,
  glasses = [],
}: {
  kind: BarPhotoKind;
  readLabels: boolean;
  glasses?: GlassOption[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const blob = await shrinkPhoto(file);
    setShot({ blob, url: URL.createObjectURL(blob) });
    if (input.current) input.current.value = "";
  };
  const close = () => {
    if (shot) URL.revokeObjectURL(shot.url);
    setShot(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="flex h-12 items-center justify-center gap-2 rounded-full border border-lounge-gold text-[16px] font-semibold text-lounge-gold"
      >
        <Icon name="camera" size={20} />
        {kind === "bottle" ? "Add a Bottle by Photo" : "Add a Glass by Photo"}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      {shot ? (
        kind === "bottle" ? (
          <BottleSheet shot={shot} readLabels={readLabels} onClose={close} />
        ) : (
          <GlassSheet shot={shot} readLabels={readLabels} glasses={glasses} onClose={close} />
        )
      ) : null}
    </>
  );
}

export function Sheet({ title, eyebrow, onClose, children }: { title: string; eyebrow?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70">
      <button type="button" aria-label="Close" onClick={onClose} className="min-h-6 flex-1" />
      <div
        className="mx-auto flex max-h-[92dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-[20px] border-t border-lounge-line bg-lounge-surface px-5 pt-4"
        style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center justify-between">
          {eyebrow ? (
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="eyebrow">{eyebrow}</span>
              <h2 className="truncate font-display text-[24px] text-lounge-text">{title}</h2>
            </div>
          ) : (
            <h2 className="font-display text-[20px] text-lounge-text">{title}</h2>
          )}
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 flex size-10 items-center justify-center text-lounge-muted">
            <Icon name="close" size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function Preview({ url, status }: { url: string; status: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the photo just taken */}
      <img src={url} alt="Your photo" className="size-[88px] flex-none rounded-[12px] object-cover" />
      <div className="min-w-0 flex-1 text-[15px] leading-snug text-lounge-muted">{status}</div>
    </div>
  );
}

const Reading = ({ what }: { what: string }) => (
  <span className="flex items-center gap-2 text-lounge-gold">
    <span className="animate-pulse">
      <Icon name="sparkle" size={18} />
    </span>
    {what}
  </span>
);

const saveBtn = "h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg disabled:opacity-60";
const label = "text-[13px] text-lounge-muted";

function BottleSheet({
  shot,
  readLabels,
  onClose,
}: {
  shot: { blob: Blob; url: string };
  readLabels: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [reading, setReading] = useState(readLabels);
  const [note, setNote] = useState<string | null>(readLabels ? null : "Fill in the details below.");
  const [matchId, setMatchId] = useState<number | null>(null);
  const [matchName, setMatchName] = useState("");
  const [existing, setExisting] = useState<{ id: number; brand: string | null }[]>([]);
  /** null = another bottle; a bottle id = a new photo of that bottle. */
  const [replaceId, setReplaceId] = useState<number | null>(null);
  const [f, setF] = useState({ brand: "", name: "", category: "spirit", abv: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));

  useEffect(() => {
    if (!readLabels) return;
    let live = true;
    scanPhoto("bottle", shot.blob)
      .then((r) => {
        if (!live) return;
        if (!r.enabled) return setNote("Fill in the details below.");
        if (r.error || !r.bottle) return setNote(r.error ?? "Couldn't read that one. Fill it in below.");
        const b = r.bottle;
        setF({ brand: b.brand, name: b.name, category: b.category, abv: b.abv != null ? String(b.abv) : "" });
        setMatchId(b.matchId);
        setMatchName(b.matchId ? b.name : "");
        setExisting(b.matchId ? (b.existing ?? []) : []);
        // Same brand as a bottle we already have? Most likely a new photo of it.
        const same = (b.existing ?? []).find(
          (e) => e.brand && b.brand && e.brand.toLowerCase() === b.brand.toLowerCase(),
        );
        setReplaceId(same?.id ?? null);
        setNote(b.matchId ? null : "Check the details, then save.");
      })
      .catch(() => live && setNote("Couldn't read that one. Fill it in below."))
      .finally(() => live && setReading(false));
    return () => {
      live = false;
    };
  }, [readLabels, shot.blob]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveBottleFromPhoto(
        {
          ...f,
          matchId: matchId ? String(matchId) : "",
          replaceBottleId: matchId && replaceId ? String(replaceId) : "",
          name: matchId ? matchName : f.name,
        },
        shot.blob,
      );
      router.refresh();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save it.");
      setSaving(false);
    }
  };

  return (
    <Sheet title="Add a Bottle" onClose={onClose}>
      <Preview
        url={shot.url}
        status={
          reading ? (
            <Reading what="Reading the label…" />
          ) : matchId ? (
            <>
              <span className="block truncate font-semibold text-lounge-text">{f.brand || matchName}</span>
              <span className="block">
                That&apos;s our <span className="text-lounge-gold">{matchName}</span>.
              </span>
            </>
          ) : (
            note
          )
        }
      />
      {matchId ? (
        <button
          type="button"
          onClick={() => {
            setMatchId(null);
            setReplaceId(null);
            setF((v) => ({ ...v, name: "" }));
            setNote("Adding it as a new bottle. What do recipes call it?");
          }} className="-mt-1 self-start text-[14px] text-lounge-muted underline underline-offset-4">
          Not that one? Add it as a new bottle
        </button>
      ) : null}
      {matchId && existing.length > 0 ? (
        <div role="radiogroup" aria-label="Which bottle is this?" className="flex flex-col gap-2">
          <span className={label}>We already have {existing.length === 1 ? "one" : existing.length}. Is this…</span>
          {[{ id: null as number | null, text: "Another bottle" }, ...existing.map((e, n) => ({ id: e.id as number | null, text: `A new photo of ${e.brand || `bottle ${n + 1}`}` }))].map((o) => (
            <button
              key={o.id ?? "new"}
              type="button"
              role="radio"
              aria-checked={replaceId === o.id}
              onClick={() => setReplaceId(o.id)}
              className={`flex min-h-12 items-center gap-3 rounded-[12px] border px-3.5 text-left text-[15px] ${
                replaceId === o.id ? "border-lounge-gold text-lounge-text" : "border-lounge-line text-lounge-muted"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex size-5 flex-none items-center justify-center rounded-full border-[1.5px] ${
                  replaceId === o.id ? "border-lounge-gold" : "border-lounge-line"
                }`}
              >
                {replaceId === o.id ? <span className="size-2.5 rounded-full bg-lounge-gold" /> : null}
              </span>
              <span className="min-w-0 truncate">{o.text}</span>
            </button>
          ))}
        </div>
      ) : null}
      <fieldset disabled={reading || saving} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={label}>Brand on the label</span>
          <input value={f.brand} onChange={set("brand")} maxLength={60} autoComplete="off" placeholder="e.g. Espolòn Blanco" className={field} />
        </label>
        {matchId ? null : (
          <>
            <label className="flex flex-col gap-1.5">
              <span className={label}>What recipes call it</span>
              <input value={f.name} onChange={set("name")} maxLength={60} autoComplete="off" placeholder="e.g. Blanco tequila" className={field} />
            </label>
            <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
              <label className="flex min-w-0 flex-col gap-1.5">
                <span className={label}>Category</span>
                <select value={f.category} onChange={set("category")} className={field}>
                  {CATEGORIES.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>ABV %</span>
                <input value={f.abv} onChange={set("abv")} inputMode="decimal" placeholder="40" className={field} />
              </label>
            </div>
          </>
        )}
      </fieldset>
      {error ? <p role="alert" className="text-[14px] text-lounge-amber">{error}</p> : null}
      <button type="button" onClick={save} disabled={reading || saving || (!matchId && !f.name.trim())} className={saveBtn}>
        {saving ? "Saving…" : "Save to the bar"}
      </button>
    </Sheet>
  );
}

function GlassSheet({
  shot,
  readLabels,
  glasses,
  onClose,
}: {
  shot: { blob: Blob; url: string };
  readLabels: boolean;
  glasses: GlassOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [reading, setReading] = useState(readLabels);
  const [glassId, setGlassId] = useState("");
  const [note, setNote] = useState<ReactNode>("Which glass is it?");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!readLabels) return;
    let live = true;
    scanPhoto("glass", shot.blob)
      .then((r) => {
        if (!live || !r.enabled) return;
        if (r.glass?.matchId) {
          setGlassId(String(r.glass.matchId));
          const name = glasses.find((g) => g.id === r.glass?.matchId)?.name ?? "";
          const d = r.glass.description;
          setNote(
            <>
              {d ? <span className="block truncate font-semibold text-lounge-text">{d[0]!.toUpperCase() + d.slice(1)}</span> : null}
              <span className="block">
                Looks like our <span className="text-lounge-gold">{name}</span>.
              </span>
            </>,
          );
        } else {
          setNote("Not sure which one this is. Pick it below.");
        }
      })
      .catch(() => live && setNote("Which glass is it?"))
      .finally(() => live && setReading(false));
    return () => {
      live = false;
    };
  }, [readLabels, shot.blob, glasses]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await uploadBarPhoto("glass", Number(glassId), shot.blob);
      router.refresh();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save it.");
      setSaving(false);
    }
  };

  return (
    <Sheet title="Add a Glass" onClose={onClose}>
      <Preview url={shot.url} status={reading ? <Reading what="Looking at the glass…" /> : note} />
      <label className="flex flex-col gap-1.5">
        <span className={label}>Glass</span>
        <select value={glassId} onChange={(e) => setGlassId(e.target.value)} disabled={reading || saving} className={field}>
          <option value="" disabled>
            Pick a glass
          </option>
          {glasses.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {error ? <p role="alert" className="text-[14px] text-lounge-amber">{error}</p> : null}
      <button type="button" onClick={save} disabled={reading || saving || !glassId} className={saveBtn}>
        {saving ? "Saving…" : "Save to our glassware"}
      </button>
    </Sheet>
  );
}
