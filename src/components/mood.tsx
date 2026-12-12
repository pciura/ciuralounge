"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";

/**
 * Set the Mood: a small music note at the top of every screen opens a panel that slides in from the right,
 * with the Sonos (Music) and the bar's WLED strips (Lights, one card per zone). A slim pill on Make Now shows what's playing.
 */

type Track = { title: string; artist: string; album: string; art: string | null };
type Music = { state: "playing" | "paused" | "stopped"; track: Track | null; from: string | null; fromId: string | null; volume: number };
type Fav = { id: string; title: string; kind: string; art: string | null };
type Zone = {
  index: number;
  name: string;
  followers: string[];
  reachable: boolean;
  on: boolean;
  bri: number;
  effect: string | null;
  color: string | null;
  hex: string | null;
};
type Lights = { zones: Zone[]; effects: { key: string; name: string; music: boolean }[]; colors: { key: string; name: string; hex: string }[] };
type Ready = { music: boolean; lights: boolean };

const OPEN_EVENT = "lounge:mood-open";
const CHANGED_EVENT = "lounge:mood-changed";
const TAB_KEY = "lounge_mood_tab";

async function getPart<T>(part: string): Promise<T | { error: string }> {
  try {
    const r = await fetch(`/api/mood?part=${part}`, { cache: "no-store" });
    return (await r.json()) as T | { error: string };
  } catch {
    return { error: "offline" };
  }
}
async function send(body: Record<string, unknown>): Promise<boolean> {
  try {
    const r = await fetch("/api/mood", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    window.dispatchEvent(new Event(CHANGED_EVENT));
    return r.ok;
  } catch {
    return false;
  }
}

/** Runs fn now and every `ms` while the page is visible and `on`. */
function usePoll(fn: () => void, ms: number, on = true) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (!on) return;
    const tick = () => document.visibilityState === "visible" && ref.current();
    tick();
    const t = setInterval(tick, ms);
    const vis = () => tick();
    document.addEventListener("visibilitychange", vis);
    window.addEventListener(CHANGED_EVENT, vis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener(CHANGED_EVENT, vis);
    };
  }, [ms, on]);
}

function Bars({ size = 14 }: { size?: number }) {
  return (
    <span aria-hidden="true" className="mood-eq flex flex-none items-end gap-[2px]" style={{ height: size }}>
      <span style={{ height: size }} />
      <span style={{ height: size, animationDelay: "0.35s" }} />
      <span style={{ height: size, animationDelay: "0.7s" }} />
    </span>
  );
}

function Art({ src, size, round = 8 }: { src: string | null; size: number; round?: number }) {
  const [bad, setBad] = useState(false);
  return (
    <span
      aria-hidden="true"
      className="flex flex-none items-center justify-center overflow-hidden border border-lounge-line bg-gradient-to-br from-[#5b3a1e] to-[#1e140c] text-lounge-text/70"
      style={{ width: size, height: size, borderRadius: round }}
    >
      {src && !bad ? (
        // eslint-disable-next-line @next/next/no-img-element -- album art from the speaker or Apple, any size
        <img src={src} alt="" width={size} height={size} className="size-full object-cover" onError={() => setBad(true)} />
      ) : (
        <Icon name="note" size={Math.round(size * 0.42)} />
      )}
    </span>
  );
}

const Play = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M8 5.5v13l10.5-6.5z" />
  </svg>
);
const Pause = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
    <path d="M8 5.5v13M16 5.5v13" />
  </svg>
);
const Skip = ({ back = false }: { back?: boolean }) => (
  <svg width={22} height={22} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" style={back ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M6 6v12l9-6z" />
    <path d="M17 6h2v12h-2z" />
  </svg>
);

function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-[30px] w-[50px] flex-none rounded-full border transition-colors disabled:opacity-40 ${on ? "border-lounge-gold bg-lounge-gold" : "border-lounge-line bg-lounge-text/10"}`}
    >
      <span
        className={`absolute top-[2px] size-6 rounded-full transition-all ${on ? "left-[22px] bg-lounge-bg" : "left-[2px] bg-lounge-muted"}`}
      />
    </button>
  );
}

function Slider({
  value,
  max,
  step,
  label,
  onChange,
  low,
  high,
}: {
  value: number;
  max: number;
  step: number;
  label: string;
  onChange: (v: number) => void;
  low: React.ReactNode;
  high: React.ReactNode;
}) {
  const [v, setV] = useState(value);
  const [drag, setDrag] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = drag ? v : value;
  const set = (n: number, wait: number) => {
    const c = Math.max(0, Math.min(max, n));
    setV(c);
    setDrag(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      onChange(c);
      setTimeout(() => setDrag(false), 1500);
    }, wait);
  };
  const nudge = "flex size-11 flex-none items-center justify-center rounded-full text-lounge-muted active:bg-lounge-text/10 active:text-lounge-gold";
  // data-noswipe: dragging here moves the slider, never the panel.
  return (
    <div data-noswipe className="flex items-center gap-1 text-lounge-muted">
      <button type="button" aria-label={`${label} down`} onClick={() => set(shown - step, 150)} className={nudge}>
        {low}
      </button>
      <input
        type="range"
        min={0}
        max={max}
        value={shown}
        aria-label={label}
        onPointerDown={() => {
          setV(value);
          setDrag(true);
        }}
        onChange={(e) => set(Number(e.target.value), 200)}
        className="mood-range min-w-0 flex-1"
        style={{ ["--fill" as string]: `${(shown / max) * 100}%`, touchAction: "none" }}
      />
      <button type="button" aria-label={`${label} up`} onClick={() => set(shown + step, 150)} className={nudge}>
        {high}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- Music

function MusicTab({ ready, bartender }: { ready: boolean; bartender: boolean }) {
  const [m, setM] = useState<Music | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [favs, setFavs] = useState<Fav[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  usePoll(
    () =>
      void getPart<{ music: Music | null }>("music").then((r) => {
        if ("error" in r) setErr(r.error);
        else {
          setErr(null);
          setM(r.music);
        }
      }),
    4000,
    ready,
  );
  useEffect(() => {
    if (!ready) return;
    void getPart<{ favorites: Fav[] }>("favorites").then((r) => setFavs("error" in r ? [] : r.favorites));
  }, [ready]);

  if (!ready) return <NotSetUp what="the Sonos" bartender={bartender} />;
  if (err && !m) return <Trouble text="Can't reach the Sonos right now. Is it switched on?" />;

  const playing = m?.state === "playing";
  const act = async (what: string, body: Record<string, unknown>) => {
    setBusy(what);
    if (what === "play" || what === "pause") setM((x) => (x ? { ...x, state: what === "play" ? "playing" : "paused" } : x));
    await send(body);
    setBusy(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-lounge-muted uppercase">
        <Icon name="speaker" size={14} />
        Playing on the Sonos
      </p>
      <section className="flex flex-col gap-2.5 rounded-[14px] border border-lounge-line bg-lounge-surface p-3">
        <div className="flex items-center gap-3">
          <Art src={m?.track?.art ?? null} size={64} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate font-display text-[16px] font-semibold">{m?.track?.title ?? (m ? "Nothing Playing" : "…")}</span>
            <span className="truncate text-[13px] text-lounge-text">{m?.track?.artist || (m?.track ? "" : "Pick a playlist below")}</span>
            {m?.from || m?.track?.album ? <span className="truncate text-[12px] text-lounge-muted">{m?.from ?? m?.track?.album}</span> : null}
          </span>
        </div>
        <div className="flex items-center justify-center gap-[18px]">
          <button type="button" aria-label="Previous song" onClick={() => act("previous", { do: "previous" })} className="flex size-11 items-center justify-center rounded-full text-lounge-text active:bg-lounge-text/10">
            <Skip back />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            disabled={busy === "play" || busy === "pause"}
            onClick={() => act(playing ? "pause" : "play", { do: playing ? "pause" : "play" })}
            className="flex size-14 items-center justify-center rounded-full bg-lounge-gold text-lounge-bg"
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button type="button" aria-label="Next song" onClick={() => act("next", { do: "next" })} className="flex size-11 items-center justify-center rounded-full text-lounge-text active:bg-lounge-text/10">
            <Skip />
          </button>
        </div>
        <Slider
          value={m?.volume ?? 0}
          max={100}
          step={5}
          label="Volume"
          onChange={(v) => {
            setM((x) => (x ? { ...x, volume: v } : x));
            void send({ do: "volume", value: v });
          }}
          low={<Icon name="volume" size={20} />}
          high={<Icon name="volumehigh" size={20} />}
        />
      </section>
      <h2 className="eyebrow">Our Playlists</h2>
      {favs === null ? (
        <p className="-mt-2 text-[14px] text-lounge-muted">Loading…</p>
      ) : favs.length === 0 ? (
        <p className="-mt-2 text-[14px] leading-relaxed text-lounge-muted">
          No playlists yet. In the Sonos app, save a playlist whose name starts with TCCL - PL and a number, like TCCL - PL2 Lounge, and it shows up here.
        </p>
      ) : (
        <ul className="-mt-2 flex flex-col">
          {favs.map((f, i) => {
            const on = m?.fromId === f.id || (!m?.fromId && m?.from === f.title);
            return (
              <li key={f.id} className={i === favs.length - 1 ? "" : "border-b border-lounge-line"}>
                <button
                  type="button"
                  onClick={() => act(`fav-${f.id}`, { do: "favorite", value: f.id })}
                  className="flex h-[54px] w-full items-center gap-2.5 text-left"
                >
                  <Art src={f.art} size={40} round={6} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`truncate text-[15px] font-semibold ${on ? "text-lounge-gold" : "text-lounge-text"}`}>{f.title}</span>
                    {f.kind ? <span className="truncate text-[12px] text-lounge-muted">{f.kind}</span> : null}
                  </span>
                  {busy === `fav-${f.id}` ? (
                    <span className="text-[12px] text-lounge-muted">Starting…</span>
                  ) : on && playing ? (
                    <Bars size={12} />
                  ) : (
                    <span className="flex size-[30px] flex-none items-center justify-center rounded-full border border-lounge-line text-lounge-gold">
                      <Play size={12} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Lights

const RAINBOW = "conic-gradient(#ff3b3b,#ffb020,#f5e83a,#3ddc6a,#2fb8ff,#7b5cff,#ff3bd0,#ff3b3b)";
const names = (list: string[]) => (list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);

/** One zone: a light and the lights that follow it through WLED sync. */
function ZoneCard({ z, lights, change }: { z: Zone; lights: Lights; change: (z: Zone, body: Record<string, unknown>) => void }) {
  const fx = lights.effects.find((e) => e.key === z.effect);
  const music = Boolean(fx?.music);
  const colors = lights.colors.filter((c) => c.key !== "rainbow" || music);
  const glow = z.hex ?? "#E8A84C";
  const off = !z.reachable;
  return (
    <section className="flex flex-col gap-3.5 rounded-[14px] border border-lounge-line bg-lounge-surface p-3.5">
      <div className="flex items-center gap-3">
        <span
          className={`flex size-11 flex-none items-center justify-center rounded-full border ${z.on ? "" : "border-lounge-line text-lounge-muted"}`}
          style={z.on ? { borderColor: glow, color: glow, boxShadow: `0 0 18px ${glow}59` } : undefined}
        >
          <Icon name="bulb" size={22} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-display text-[17px] font-semibold">{z.name}</span>
          <span className="truncate text-[13px] text-lounge-muted">
            {off ? "Can't reach it" : z.followers.length ? `With ${names(z.followers)}` : "On its own"}
          </span>
        </span>
        <Switch on={z.on} label={z.name} disabled={off} onChange={(on) => change({ ...z, on }, { do: "light", index: z.index, value: on })} />
      </div>
      <Slider
        value={z.bri}
        max={255}
        step={25}
        label={`${z.name} brightness`}
        onChange={(v) => change({ ...z, on: true, bri: Math.max(1, v) }, { do: "brightness", index: z.index, value: Math.max(1, v) })}
        low={<Icon name="sundim" size={20} />}
        high={<Icon name="sun" size={20} />}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
        {lights.effects.map((e) => {
          const on = z.on && z.effect === e.key;
          return (
            <button
              key={e.key}
              type="button"
              disabled={off}
              aria-pressed={on}
              onClick={() =>
                change(
                  { ...z, on: true, effect: e.key, color: !e.music && z.color === "rainbow" ? "gold" : z.color },
                  { do: "look", index: z.index, effect: e.key },
                )
              }
              className={`flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-[10px] border px-2 text-[14px] font-semibold disabled:opacity-40 ${on ? "border-lounge-gold bg-lounge-gold/10 text-lounge-gold" : "border-lounge-line text-lounge-text"}`}
            >
              {e.music ? <Icon name="note" size={14} /> : null}
              <span className="truncate">{e.name}</span>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-5 justify-items-center gap-y-2">
        {colors.map((c) => {
          const on = z.on && z.color === c.key;
          return (
            <button
              key={c.key}
              type="button"
              disabled={off}
              aria-label={c.name}
              aria-pressed={on}
              title={c.name}
              onClick={() => change({ ...z, on: true, color: c.key, hex: c.hex || null }, { do: "look", index: z.index, color: c.key })}
              className={`flex size-11 items-center justify-center rounded-full border-2 disabled:opacity-40 ${on ? "border-lounge-gold" : "border-transparent"}`}
            >
              <span className="size-[30px] rounded-full border border-black/30" style={{ background: c.hex || RAINBOW }} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function LightsTab({ ready, bartender }: { ready: boolean; bartender: boolean }) {
  const [s, setS] = useState<Lights | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const hold = useRef(0);

  const load = useCallback(
    () =>
      void getPart<{ lights: Lights | null }>("lights").then((r) => {
        if (Date.now() < hold.current) return; // don't undo a tap that's still on its way
        if ("error" in r) setErr(r.error);
        else {
          setErr(null);
          setS(r.lights);
        }
      }),
    [],
  );
  usePoll(load, 5000, ready);

  if (!ready) return <NotSetUp what="the lights" bartender={bartender} />;
  if (err && !s) return <Trouble text="Can't reach the lights right now." />;
  if (!s) return <p className="text-[14px] text-lounge-muted">Loading…</p>;

  const change = (z: Zone, body: Record<string, unknown>) => {
    hold.current = Date.now() + 2500;
    setS({ ...s, zones: s.zones.map((x) => (x.index === z.index ? z : x)) });
    void send(body).then(() => {
      hold.current = 0;
      setTimeout(load, 400);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {s.zones.map((z) => (
        <ZoneCard key={z.index} z={z} lights={s} change={change} />
      ))}
    </div>
  );
}

function NotSetUp({ what, bartender }: { what: string; bartender: boolean }) {
  return (
    <div className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <p className="eyebrow">Not Set Up Yet</p>
      <p className="mt-2 text-[15px] leading-relaxed text-lounge-muted">
        {bartender ? (
          <>
            Add the address of {what} under <a href="/who" className="font-semibold text-lounge-gold">Sound and Lights</a> on Who&apos;s Mixing.
          </>
        ) : (
          `Paul still needs to connect ${what}.`
        )}
      </p>
    </div>
  );
}
const Trouble = ({ text }: { text: string }) => (
  <div className="rounded-[14px] border border-lounge-line bg-lounge-surface p-4 text-[15px] leading-relaxed text-lounge-muted">{text}</div>
);

// ---------------------------------------------------------------- Panel

function Panel({ ready, bartender, onClose }: { ready: Ready; bartender: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"music" | "lights">(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(TAB_KEY) : null;
    if (saved === "lights" || saved === "music") return saved;
    return ready.music || !ready.lights ? "music" : "lights";
  });
  const [shown, setShown] = useState(false);
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const close = useCallback(() => {
    setShown(false);
    setTimeout(onClose, 220);
  }, [onClose]);

  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true));
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(r);
      html.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [close]);
  const pick = (t: "music" | "lights") => {
    setTab(t);
    localStorage.setItem(TAB_KEY, t);
  };

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Set the Mood">
      <button
        type="button"
        aria-label="Close"
        onClick={close}
        className={`absolute inset-0 bg-[rgba(8,6,5,0.6)] transition-opacity duration-200 ${shown ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        onPointerDown={(e) => {
          // Sliders (volume, brightness) keep the finger; only the rest of the panel swipes it closed.
          start.current = (e.target as HTMLElement).closest("[data-noswipe]") ? null : { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          const x = e.clientX - start.current.x;
          if (Math.abs(x) > Math.abs(e.clientY - start.current.y) && x > 0) setDx(x);
        }}
        onPointerUp={() => {
          start.current = null;
          if (dx > 80) close();
          setDx(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDx(0);
        }}
        style={{ transform: shown ? `translateX(${dx}px)` : "translateX(100%)", transition: dx ? "none" : "transform 220ms ease-out" }}
        className="absolute top-0 right-0 bottom-0 flex w-[min(340px,calc(100vw-40px))] touch-pan-y flex-col gap-3.5 overflow-y-auto overscroll-contain border-l border-lounge-gold bg-[#1a1511] px-[18px] pt-[calc(env(safe-area-inset-top)+18px)] pb-[calc(env(safe-area-inset-bottom)+20px)] shadow-[-18px_0_40px_rgba(0,0,0,0.55)]"
      >
        <div className="flex h-9 flex-none items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold tracking-[0.04em] text-lounge-gold">Set the Mood</h2>
          <button type="button" aria-label="Close" onClick={close} className="flex size-9 items-center justify-center rounded-full border border-lounge-line text-lounge-muted">
            <Icon name="close" size={16} />
          </button>
        </div>
        <div role="tablist" className="flex flex-none gap-1 rounded-full border border-lounge-line bg-lounge-surface p-[3px]">
          {(
            [
              ["music", "Music", "note"],
              ["lights", "Lights", "bulb"],
            ] as const
          ).map(([k, label, icon]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => pick(k)}
              className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-bold ${tab === k ? "bg-lounge-gold text-lounge-bg" : "text-lounge-text"}`}
            >
              <Icon name={icon} size={16} />
              {label}
            </button>
          ))}
        </div>
        {tab === "music" ? <MusicTab ready={ready.music} bartender={bartender} /> : <LightsTab ready={ready.lights} bartender={bartender} />}
      </aside>
    </div>
  );
}

/** The music note at the top right, next to who's mixing. */
export function MoodButton({ ready, bartender }: { ready: Ready; bartender: boolean }) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const shut = useCallback(() => setOpen(false), []);
  // Make Now has the big logo in the middle: the note sits in the top-left corner there, opposite your initial.
  const home = usePathname() === "/";
  useEffect(() => {
    const o = () => setOpen(true);
    const p = (e: Event) => setPlaying(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(OPEN_EVENT, o);
    window.addEventListener("lounge:mood-playing", p);
    return () => {
      window.removeEventListener(OPEN_EVENT, o);
      window.removeEventListener("lounge:mood-playing", p);
    };
  }, []);
  return (
    <>
      <button
        type="button"
        aria-label="Set the Mood: music and lights"
        onClick={() => setOpen(true)}
        className={`absolute top-[calc(env(safe-area-inset-top)+16px)] z-[5] flex size-[52px] items-center justify-center ${home ? "left-3" : "right-[60px]"}`}
      >
        <span className="relative flex size-[34px] items-center justify-center rounded-full border border-lounge-line text-lounge-gold">
          <Icon name="note" size={18} />
          {playing ? <span className="absolute top-0 right-0 size-2 rounded-full border-2 border-lounge-bg bg-lounge-gold" /> : null}
        </span>
      </button>
      {open ? <Panel ready={ready} bartender={bartender} onClose={shut} /> : null}
    </>
  );
}

/** Make Now: a slim pill with the song that's on, only while music is playing or paused. */
export function NowPlaying() {
  const [m, setM] = useState<Music | null>(null);
  usePoll(
    () =>
      void getPart<{ music: Music | null }>("music").then((r) => {
        const music = "error" in r ? null : r.music;
        setM(music);
        window.dispatchEvent(new CustomEvent("lounge:mood-playing", { detail: music?.state === "playing" }));
      }),
    15000,
  );
  if (!m || !m.track || m.state === "stopped") return null;
  const playing = m.state === "playing";
  return (
    <div className="flex h-11 items-center gap-2.5 rounded-full border border-lounge-line bg-lounge-surface pr-1.5 pl-3.5">
      <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className="flex h-full min-w-0 flex-1 items-center gap-2.5 text-left">
        {playing ? <Bars /> : <Icon name="note" size={16} />}
        <span className="min-w-0 flex-1 truncate text-[14px]">
          <span className="font-semibold">{m.track.title}</span>
          {m.track.artist ? <span className="text-lounge-muted"> · {m.track.artist}</span> : null}
        </span>
      </button>
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={() => {
          setM({ ...m, state: playing ? "paused" : "playing" });
          void send({ do: playing ? "pause" : "play" });
        }}
        className="flex size-8 flex-none items-center justify-center rounded-full border border-lounge-gold text-lounge-gold"
      >
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
    </div>
  );
}
