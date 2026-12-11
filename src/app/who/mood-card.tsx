"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import type { MoodSetup } from "@/server/mood";
import { saveMood } from "./actions";

const FIELD =
  "h-11 w-full min-w-0 rounded-[12px] border border-lounge-line bg-lounge-bg px-3 text-[16px] text-lounge-text placeholder:text-lounge-muted focus:border-lounge-gold focus:outline-none";

function Dot({ ok }: { ok: boolean | null | undefined }) {
  if (ok === null || ok === undefined) return <span className="size-5 flex-none" />;
  return ok ? (
    <span className="flex size-5 flex-none items-center justify-center text-lounge-mint" aria-label="Found it">
      <Icon name="check" size={18} />
    </span>
  ) : (
    <span className="flex size-5 flex-none items-center justify-center text-lounge-amber" aria-label="No answer">
      <Icon name="close" size={16} />
    </span>
  );
}

/** Bartender only: where the Sonos and the WLED light strips live on the home network. */
export function MoodCard({ setup }: { setup: MoodSetup }) {
  const router = useRouter();
  const [sonos, setSonos] = useState(setup.sonos);
  const [lights, setLights] = useState(setup.lights);
  const [check, setCheck] = useState<{ sonos: boolean | null; lights: (boolean | null)[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      setError(null);
      const res = await saveMood({ sonos, lights });
      if ("error" in res) {
        setError(res.error);
        setCheck(null);
      } else {
        setCheck(res.check);
        setLights((ls) => ls.filter((l) => l.name.trim() || l.host.trim()));
        router.refresh();
      }
    });

  return (
    <section className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <h2 className="eyebrow">Sound and Lights</h2>
      <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
        For Set the Mood. The addresses are on the home network: the Sonos app shows the speaker&apos;s under Settings, System, About My System, and each WLED light&apos;s is on its device page in Home Assistant.
      </p>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-lounge-text">Sonos</span>
          <span className="flex items-center gap-2">
            <input
              value={sonos}
              onChange={(e) => setSonos(e.target.value)}
              inputMode="decimal"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="192.168.1.40"
              className={FIELD}
            />
            <Dot ok={check?.sonos} />
          </span>
        </label>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-lounge-text">WLED Lights</span>
          {lights.map((l, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_20px] items-center gap-2">
              <input
                value={l.name}
                onChange={(e) => setLights((ls) => ls.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                aria-label={`Light ${i + 1} name`}
                placeholder="Name"
                autoComplete="off"
                className={FIELD}
              />
              <input
                value={l.host}
                onChange={(e) => setLights((ls) => ls.map((x, j) => (j === i ? { ...x, host: e.target.value } : x)))}
                aria-label={`${l.name || `Light ${i + 1}`} address`}
                inputMode="decimal"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="192.168.1.50"
                className={FIELD}
              />
              <Dot ok={check?.lights[i]} />
            </div>
          ))}
          {lights.length < 12 ? (
            <button
              type="button"
              onClick={() => setLights((ls) => [...ls, { name: "", host: "" }])}
              className="flex h-9 items-center gap-1.5 self-start text-[14px] font-semibold text-lounge-gold"
            >
              <Icon name="plus" size={16} />
              Add a Light
            </button>
          ) : null}
          <p className="text-[13px] leading-snug text-lounge-muted">To remove a light, clear its name and address.</p>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="flex h-11 items-center justify-center rounded-full bg-lounge-gold text-[15px] font-bold whitespace-nowrap text-lounge-bg disabled:opacity-50"
        >
          {pending ? "Checking…" : "Save and Check"}
        </button>
      </form>
      {error ? (
        <p role="alert" className="text-[14px] leading-snug text-balance text-lounge-amber">
          {error}
        </p>
      ) : check ? (
        <p className="text-[14px] leading-snug text-balance text-lounge-muted">
          Saved. A check means it answered; an X means nothing answered at that address.
        </p>
      ) : null}
    </section>
  );
}
