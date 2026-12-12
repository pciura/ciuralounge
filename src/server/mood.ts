import { eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { settings } from "./db/schema";

/**
 * Set the Mood: our Sonos and the WLED light strips at the bar.
 * The server talks to them directly on the home network (both sit on the same network as linux01),
 * so the phones only ever talk to our own server. No accounts, no cloud, nothing leaves the house.
 *
 * Sonos: the speaker's own local control (UPnP, port 1400). Music comes from "My Sonos" (Sonos favorites):
 * the Apple Music playlists Paul adds there in the Sonos app. The speaker streams them itself.
 * WLED: each controller's JSON API (/json/state, /json/eff). The app sets effect and color itself, per zone (see below).
 */

const db = (d?: Db) => d ?? getDb().db;
const KEY = "mood";
const TIMEOUT_MS = 2500;

export type MoodLight = { name: string; host: string };
export type MoodSetup = { sonos: string; lights: MoodLight[] };

/** The four WLED controllers Paul has; only their addresses need filling in. */
export const DEFAULT_LIGHTS: MoodLight[] = ["Bar", "DJ Booth", "DJ Sign", "DJ Verticals"].map((name) => ({ name, host: "" }));
const MAX_LIGHTS = 12;

/** An IPv4 address or a local name, with an optional port. Nothing else is ever fetched. */
const HOST_RE = /^(?:(?:\d{1,3}\.){3}\d{1,3}|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*)(?::\d{1,5})?$/i;
export function cleanHost(raw: string): string | null {
  let h = raw.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  if (!h) return "";
  h = h.toLowerCase();
  return HOST_RE.test(h) ? h : null;
}

export function getMoodSetup(d?: Db): MoodSetup {
  const v = db(d).select().from(settings).where(eq(settings.key, KEY)).get()?.value;
  if (!v) return { sonos: "", lights: DEFAULT_LIGHTS.map((l) => ({ ...l })) };
  try {
    const j = JSON.parse(v) as Partial<MoodSetup>;
    return {
      sonos: typeof j.sonos === "string" ? j.sonos : "",
      lights: Array.isArray(j.lights)
        ? j.lights.filter((l) => l && typeof l.name === "string" && typeof l.host === "string").slice(0, MAX_LIGHTS)
        : [],
    };
  } catch {
    return { sonos: "", lights: DEFAULT_LIGHTS.map((l) => ({ ...l })) };
  }
}

/** Saves the addresses. Returns an error message for anything that isn't an address. */
export function saveMoodSetup(input: { sonos: string; lights: MoodLight[] }, d?: Db): { ok: true } | { error: string } {
  const sonos = cleanHost(input.sonos ?? "");
  if (sonos === null) return { error: "The Sonos address should look like 192.168.1.40." };
  const lights: MoodLight[] = [];
  for (const l of (input.lights ?? []).slice(0, MAX_LIGHTS)) {
    const name = String(l.name ?? "").trim().slice(0, 40);
    const host = cleanHost(String(l.host ?? ""));
    if (host === null) return { error: `The address for ${name || "a light"} should look like 192.168.1.50.` };
    if (!name && !host) continue;
    if (!name) return { error: "Every light needs a name." };
    lights.push({ name, host });
  }
  const value = JSON.stringify({ sonos, lights });
  db(d).insert(settings).values({ key: KEY, value }).onConflictDoUpdate({ target: settings.key, set: { value } }).run();
  return { ok: true };
}

/** Whether to show the music note at all: once the Sonos or any light has an address. */
export function moodReady(d?: Db): { music: boolean; lights: boolean } {
  const s = getMoodSetup(d);
  return { music: Boolean(s.sonos), lights: s.lights.some((l) => l.host) };
}

// ---------------------------------------------------------------- XML helpers

const ENT: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&amp;": "&" };
export const xmlUnescape = (s: string) =>
  s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (m) => {
    if (m[1] === "#") {
      const n = m[2] === "x" || m[2] === "X" ? parseInt(m.slice(3, -1), 16) : parseInt(m.slice(2, -1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENT[m.toLowerCase()] ?? m;
  });
export const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** The text inside the first <tag>…</tag> (namespace prefix included in tag), still escaped. */
function tagText(xml: string, tag: string): string | null {
  const re = new RegExp(`<${tag.replace(":", "\\:")}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag.replace(":", "\\:")}>`);
  const m = re.exec(xml);
  return m ? (m[1] ?? "") : null;
}
const textOf = (xml: string, tag: string) => {
  const t = tagText(xml, tag);
  return t === null ? null : xmlUnescape(t).trim();
};

export type Track = { title: string; artist: string; album: string; art: string | null };
/** One track's details from Sonos DIDL-Lite metadata. */
export function parseTrack(didl: string): Track | null {
  if (!didl || !didl.includes("<")) return null;
  const stream = textOf(didl, "r:streamContent");
  let title = textOf(didl, "dc:title") ?? "";
  let artist = textOf(didl, "dc:creator") ?? textOf(didl, "upnp:artist") ?? "";
  // Radio: "Artist - Title" arrives as stream content.
  if (stream && !stream.startsWith("ZPSTR_")) {
    const [a, ...t] = stream.split(" - ");
    if (t.length) {
      artist = (a ?? "").trim();
      title = t.join(" - ").trim();
    } else title = stream;
  }
  if (!title || title.startsWith("x-sonos")) return null;
  return { title, artist, album: textOf(didl, "upnp:album") ?? "", art: textOf(didl, "upnp:albumArtURI") };
}

export type Favorite = { id: string; title: string; kind: string; art: string | null; uri: string; meta: string };
/** "My Sonos": the favorites list (DIDL-Lite from ContentDirectory Browse FV:2). */
export function parseFavorites(didl: string): Favorite[] {
  const out: Favorite[] = [];
  for (const m of didl.matchAll(/<item\b([^>]*)>([\s\S]*?)<\/item>/g)) {
    const id = /\bid="([^"]*)"/.exec(m[1] ?? "")?.[1] ?? "";
    const body = m[2] ?? "";
    const uri = textOf(body, "res") ?? "";
    const meta = textOf(body, "r:resMD") ?? "";
    const title = textOf(body, "dc:title") ?? "";
    if (!title) continue;
    out.push({
      id: xmlUnescape(id),
      title,
      kind: textOf(body, "r:description") ?? "",
      art: textOf(body, "upnp:albumArtURI"),
      uri,
      meta,
    });
  }
  return out;
}

/**
 * Only our own Sonos playlists show in the app: the name starts with "TCCL - PL" and a number,
 * and anything may follow, like "TCCL - PL3 Xmas" or "TCCL PL4 Panto Xmas" (Paul, 2026-12-12).
 * Spacing, the dash and case don't matter.
 */
const OUR_PLAYLIST = /^\s*TCCL\s*-?\s*PL\s*(\d+)(?!\d)/i;
export const isOurPlaylist = (title: string) => OUR_PLAYLIST.test(title);

/** Saved Sonos playlists (Browse SQ:), only ours, in number order. They play through the queue. */
export function parsePlaylists(didl: string): Favorite[] {
  const out: (Favorite & { n: number })[] = [];
  for (const m of didl.matchAll(/<container\b([^>]*)>([\s\S]*?)<\/container>/g)) {
    const attrs = m[1] ?? "";
    const body = m[2] ?? "";
    const id = xmlUnescape(/\bid="([^"]*)"/.exec(attrs)?.[1] ?? "");
    const title = textOf(body, "dc:title") ?? "";
    const n = OUR_PLAYLIST.exec(title)?.[1];
    const uri = textOf(body, "res") ?? "";
    if (!id || !n || !uri) continue;
    const count = Number(/\bchildCount="(\d+)"/.exec(attrs)?.[1] ?? NaN);
    const meta =
      `<DIDL-Lite xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" xmlns:r="urn:schemas-rinconnetworks-com:metadata-1-0/" xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/">` +
      `<item id="${xmlEscape(id)}" parentID="SQ:" restricted="true"><dc:title>${xmlEscape(title)}</dc:title><upnp:class>object.container.playlistContainer</upnp:class>` +
      `<desc id="cdudn" nameSpace="urn:schemas-rinconnetworks-com:metadata-1-0/">RINCON_AssociatedZPUDN</desc></item></DIDL-Lite>`;
    out.push({ id, title, kind: Number.isFinite(count) ? `Sonos Playlist · ${count} Songs` : "Sonos Playlist", art: textOf(body, "upnp:albumArtURI"), uri, meta, n: Number(n) });
  }
  return out.sort((a, b) => a.n - b.n).map((f) => ({ id: f.id, title: f.title, kind: f.kind, art: f.art, uri: f.uri, meta: f.meta }));
}

/** Radio and stations play straight away; playlists, albums and songs go through the queue. */
export function playsDirect(uri: string): boolean {
  return /^(x-sonosapi-stream|x-sonosapi-radio|x-rincon-mp3radio|x-sonosapi-hls|x-sonosapi-hls-static|aac|hls-radio|x-rincon-stream):/i.test(uri);
}

// ---------------------------------------------------------------- Sonos (UPnP)

const SERVICES = {
  AVTransport: "/MediaRenderer/AVTransport/Control",
  RenderingControl: "/MediaRenderer/RenderingControl/Control",
  ContentDirectory: "/MediaServer/ContentDirectory/Control",
} as const;
type Service = keyof typeof SERVICES;

export class MoodError extends Error {}

const baseUrl = (host: string, port: number) => (/:\d+$/.test(host) ? `http://${host}` : `http://${host}:${port}`);

async function soap(host: string, service: Service, action: string, args: [string, string | number][]): Promise<string> {
  const body =
    `<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body>` +
    `<u:${action} xmlns:u="urn:schemas-upnp-org:service:${service}:1">` +
    args.map(([k, v]) => `<${k}>${xmlEscape(String(v))}</${k}>`).join("") +
    `</u:${action}></s:Body></s:Envelope>`;
  let res: Response;
  try {
    res = await fetch(baseUrl(host, 1400) + SERVICES[service], {
      method: "POST",
      headers: { "Content-Type": 'text/xml; charset="utf-8"', SOAPACTION: `"urn:schemas-upnp-org:service:${service}:1#${action}"` },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new MoodError("unreachable");
  }
  const text = await res.text();
  if (!res.ok) {
    const code = tagText(text, "errorCode");
    throw new MoodError(`sonos ${action} failed${code ? ` (${code})` : ""}`);
  }
  return text;
}

const uidCache = new Map<string, string>();
async function sonosUid(host: string): Promise<string> {
  const hit = uidCache.get(host);
  if (hit) return hit;
  let text = "";
  try {
    const r = await fetch(baseUrl(host, 1400) + "/xml/device_description.xml", { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    text = await r.text();
  } catch {
    throw new MoodError("unreachable");
  }
  const uid = /<UDN>uuid:(RINCON_[0-9A-Fa-f]+)<\/UDN>/.exec(text)?.[1];
  if (!uid) throw new MoodError("not a Sonos");
  uidCache.set(host, uid);
  return uid;
}

/** What we last started, so the panel can say which playlist is on. */
let started: { host: string; title: string; id: string } | null = null;

export type MusicStatus = {
  state: "playing" | "paused" | "stopped";
  track: Track | null;
  from: string | null;
  fromId: string | null;
  volume: number;
};

export async function musicStatus(d?: Db): Promise<MusicStatus> {
  const host = getMoodSetup(d).sonos;
  if (!host) throw new MoodError("not set up");
  const [ti, pi, vol, mi] = await Promise.all([
    soap(host, "AVTransport", "GetTransportInfo", [["InstanceID", 0]]),
    soap(host, "AVTransport", "GetPositionInfo", [["InstanceID", 0]]),
    soap(host, "RenderingControl", "GetVolume", [["InstanceID", 0], ["Channel", "Master"]]),
    soap(host, "AVTransport", "GetMediaInfo", [["InstanceID", 0]]),
  ]);
  const st = textOf(ti, "CurrentTransportState") ?? "";
  const state = st === "PLAYING" || st === "TRANSITIONING" ? "playing" : st === "PAUSED_PLAYBACK" ? "paused" : "stopped";
  let track = parseTrack(textOf(pi, "TrackMetaData") ?? "");
  const media = parseTrack(textOf(mi, "CurrentURIMetaData") ?? "");
  if (!track && media) track = media;
  const fromStarted = started && started.host === host ? started : null;
  return {
    state,
    track: track ? { ...track, art: artUrl(track.art) } : null,
    from: fromStarted?.title ?? (media && media.title !== track?.title ? media.title : null),
    fromId: fromStarted?.id ?? null,
    volume: Math.max(0, Math.min(100, Number(textOf(vol, "CurrentVolume") ?? 0) || 0)),
  };
}

/** Album art: Sonos gives a path on the speaker, which the phone can't reach; our server fetches it. */
export function artUrl(art: string | null): string | null {
  if (!art) return null;
  if (art.startsWith("/getaa?") || art.startsWith("/img/")) return `/api/mood/art?p=${encodeURIComponent(art)}`;
  if (art.startsWith("https://")) return art;
  return null;
}

/** The speaker's own album art, fetched for the phone. Only paths on our Sonos. */
export async function fetchArt(p: string, d?: Db): Promise<Response | null> {
  const host = getMoodSetup(d).sonos;
  if (!host || !(p.startsWith("/getaa?") || p.startsWith("/img/"))) return null;
  try {
    const r = await fetch(baseUrl(host, 1400) + p, { signal: AbortSignal.timeout(4000) });
    return r.ok ? r : null;
  } catch {
    return null;
  }
}

let favCache: { host: string; at: number; list: Favorite[] } | null = null;
export async function favorites(d?: Db, fresh = false): Promise<Favorite[]> {
  const host = getMoodSetup(d).sonos;
  if (!host) throw new MoodError("not set up");
  if (!fresh && favCache && favCache.host === host && Date.now() - favCache.at < 60_000) return favCache.list;
  const browse = (id: string) =>
    soap(host, "ContentDirectory", "Browse", [
      ["ObjectID", id],
      ["BrowseFlag", "BrowseDirectChildren"],
      ["Filter", "dc:title,res,dc:creator,upnp:artist,upnp:album,upnp:albumArtURI"],
      ["StartingIndex", 0],
      ["RequestedCount", 100],
      ["SortCriteria", ""],
    ]);
  // Only our own "TCCL - PL<n> …" lists (Paul, 2026-12-12): Sonos playlists first, then My Sonos favorites with that name.
  const [sq, fv] = await Promise.all([browse("SQ:").catch(() => ""), browse("FV:2").catch(() => "")]);
  if (!sq && !fv) throw new MoodError("unreachable");
  const key = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const seen = new Set<string>();
  const list = [...parsePlaylists(textOf(sq, "Result") ?? ""), ...parseFavorites(textOf(fv, "Result") ?? "").filter((f) => isOurPlaylist(f.title))]
    .filter((f) => !seen.has(key(f.title)) && Boolean(seen.add(key(f.title))))
    .map((f) => ({ ...f, art: artUrl(f.art) }));
  favCache = { host, at: Date.now(), list };
  return list;
}

export async function playFavorite(id: string, d?: Db): Promise<void> {
  const host = getMoodSetup(d).sonos;
  if (!host) throw new MoodError("not set up");
  const fav = (await favorites(d)).find((f) => f.id === id) ?? (await favorites(d, true)).find((f) => f.id === id);
  if (!fav || !fav.uri) throw new MoodError("favorite not found");
  if (playsDirect(fav.uri)) {
    await soap(host, "AVTransport", "SetAVTransportURI", [["InstanceID", 0], ["CurrentURI", fav.uri], ["CurrentURIMetaData", fav.meta]]);
  } else {
    const uid = await sonosUid(host);
    await soap(host, "AVTransport", "RemoveAllTracksFromQueue", [["InstanceID", 0]]);
    await soap(host, "AVTransport", "AddURIToQueue", [
      ["InstanceID", 0],
      ["EnqueuedURI", fav.uri],
      ["EnqueuedURIMetaData", fav.meta],
      ["DesiredFirstTrackNumberEnqueued", 0],
      ["EnqueueAsNext", 0],
    ]);
    await soap(host, "AVTransport", "SetAVTransportURI", [["InstanceID", 0], ["CurrentURI", `x-rincon-queue:${uid}#0`], ["CurrentURIMetaData", ""]]);
  }
  await soap(host, "AVTransport", "Play", [["InstanceID", 0], ["Speed", 1]]);
  started = { host, title: fav.title, id: fav.id };
}

export async function musicControl(action: "play" | "pause" | "next" | "previous", d?: Db): Promise<void> {
  const host = getMoodSetup(d).sonos;
  if (!host) throw new MoodError("not set up");
  const name = { play: "Play", pause: "Pause", next: "Next", previous: "Previous" }[action];
  await soap(host, "AVTransport", name, action === "play" ? [["InstanceID", 0], ["Speed", 1]] : [["InstanceID", 0]]);
}

export async function setVolume(v: number, d?: Db): Promise<void> {
  const host = getMoodSetup(d).sonos;
  if (!host) throw new MoodError("not set up");
  const n = Math.round(Math.max(0, Math.min(100, Number(v) || 0)));
  await soap(host, "RenderingControl", "SetVolume", [["InstanceID", 0], ["Channel", "Master"], ["DesiredVolume", n]]);
}

// ---------------------------------------------------------------- WLED

/**
 * Lights work in zones (Paul, 2026-12-11). WLED's own sync decides who follows whom: a light that listens to a
 * sync group another light sends on is that light's follower (Bar and DJ Sign follow the DJ Booth), and the app
 * only talks to the zone's leader. A light nobody leads is a zone of its own (DJ Verticals, the volume meter).
 * Looks are set directly (effect + color), no WLED presets needed.
 */

type WledSeg = { id?: number; fx?: number; pal?: number; col?: number[][] };
type WledState = { on?: boolean; bri?: number; seg?: WledSeg[]; udpn?: { send?: boolean; recv?: boolean; sgrp?: number; rgrp?: number } };
async function wled<T>(host: string, path: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(baseUrl(host, 80) + path, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new MoodError("unreachable");
  }
  if (!r.ok) throw new MoodError(`wled ${r.status}`);
  return (await r.json()) as T;
}

/** Solid, plus three music effects that bounce to the sound (each light's own microphone). Paul's picks from his presets. */
export const EFFECTS = [
  { key: "solid", name: "Solid", wled: "Solid", id: 0, music: false },
  { key: "gravimeter", name: "Gravimeter", wled: "Gravimeter", id: 132, music: true },
  { key: "noisemeter", name: "Noisemeter", wled: "Noisemeter", id: 136, music: true },
  { key: "ripple", name: "Ripple Peak", wled: "Ripple Peak", id: 148, music: true },
] as const;
export type EffectKey = (typeof EFFECTS)[number]["key"];

/** Colors as RGBW: our strips have a white chip, set by hand (no auto white). Music effects color through a palette, which only uses RGB. */
export const COLORS = [
  { key: "white", name: "Warm White", rgbw: [255, 170, 90, 255], hex: "#f6dcb4" },
  { key: "candle", name: "Candlelight", rgbw: [255, 90, 0, 70], hex: "#ff8a3d" },
  { key: "gold", name: "Gold", rgbw: [255, 160, 0, 0], hex: "#ffa000" },
  { key: "red", name: "Red", rgbw: [255, 0, 0, 0], hex: "#ff2a2a" },
  { key: "pink", name: "Pink", rgbw: [255, 0, 90, 0], hex: "#ff3d8b" },
  { key: "purple", name: "Purple", rgbw: [140, 0, 255, 0], hex: "#9b3dff" },
  { key: "blue", name: "Blue", rgbw: [0, 40, 255, 0], hex: "#2f5bff" },
  { key: "teal", name: "Teal", rgbw: [0, 200, 160, 0], hex: "#1fc9a5" },
  { key: "green", name: "Green", rgbw: [0, 255, 40, 0], hex: "#33e05a" },
  { key: "rainbow", name: "Rainbow", rgbw: [255, 0, 0, 0], hex: "" },
] as const;
export type ColorKey = (typeof COLORS)[number]["key"];
/** WLED palettes: "* Color 1" follows the color we send; "Rainbow" ignores it (music effects only). */
const PAL_COLOR = 2;
const PAL_RAINBOW = 11;

/** Effect ids by name per controller (they can move between WLED versions), cached for the session. */
const effectCache = new Map<string, Map<string, number>>();
async function effectId(host: string, key: EffectKey): Promise<number> {
  const e = EFFECTS.find((x) => x.key === key)!;
  let byName = effectCache.get(host);
  if (!byName) {
    byName = new Map();
    try {
      (await wled<string[]>(host, "/json/eff")).forEach((n, i) => byName!.set(n, i));
      effectCache.set(host, byName);
    } catch {
      /* fall back to the 16.0 numbers */
    }
  }
  return byName.get(e.wled) ?? e.id;
}

export type Zone = {
  index: number;
  name: string;
  followers: string[];
  reachable: boolean;
  on: boolean;
  bri: number;
  effect: EffectKey | null;
  color: ColorKey | null;
  hex: string | null;
};

const hex = (c?: number[]) => (c && c.length >= 3 ? "#" + c.slice(0, 3).map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, "0")).join("") : null);
const sameColor = (a: readonly number[], b?: number[]) => Boolean(b) && a.every((v, i) => (b![i] ?? 0) === v);

/** Which effect and color a light shows, if it's one of ours. */
export function readLook(s: WledState, ids: Map<EffectKey, number>): { effect: EffectKey | null; color: ColorKey | null } {
  const seg = s.seg?.[0];
  const effect = EFFECTS.find((e) => (ids.get(e.key) ?? e.id) === seg?.fx)?.key ?? null;
  const music = effect !== null && effect !== "solid";
  const color = music && seg?.pal === PAL_RAINBOW ? "rainbow" : (COLORS.find((c) => c.key !== "rainbow" && sameColor(c.rgbw, seg?.col?.[0]))?.key ?? null);
  return { effect, color };
}

/** Who follows whom, from each light's sync settings: listening on a group the other sends on. */
export function zonesOf(lights: { index: number; state: WledState | null }[]): Map<number, number[]> {
  const leaderOf = new Map<number, number>();
  for (const f of lights) {
    const u = f.state?.udpn;
    if (!u?.recv || !u.rgrp) continue;
    const lead = lights.find((l) => l !== f && l.state?.udpn?.send && (l.state.udpn.sgrp ?? 0) & u.rgrp!);
    if (lead) leaderOf.set(f.index, lead.index);
  }
  const zones = new Map<number, number[]>();
  for (const l of lights) {
    let root = l.index;
    for (let hops = 0; leaderOf.has(root) && hops < lights.length; hops++) root = leaderOf.get(root)!;
    if (!zones.has(root)) zones.set(root, []);
    if (root !== l.index) zones.get(root)!.push(l.index);
  }
  // A leader that turned out to follow someone itself is merged above; keep zone order as set up.
  return new Map([...zones.entries()].sort(([a], [b]) => a - b));
}

export type LightsStatus = {
  zones: Zone[];
  effects: { key: EffectKey; name: string; music: boolean }[];
  colors: { key: ColorKey; name: string; hex: string }[];
};

export async function lightsStatus(d?: Db): Promise<LightsStatus> {
  const all = getMoodSetup(d).lights.map((l, index) => ({ ...l, index })).filter((l) => l.host);
  const read = await Promise.all(
    all.map(async (l) => {
      try {
        const state = await wled<WledState>(l.host, "/json/state");
        const ids = new Map<EffectKey, number>();
        for (const e of EFFECTS) ids.set(e.key, await effectId(l.host, e.key));
        return { ...l, state, ids };
      } catch {
        return { ...l, state: null, ids: new Map<EffectKey, number>() };
      }
    }),
  );
  const zones: Zone[] = [];
  for (const [root, followers] of zonesOf(read)) {
    const l = read.find((x) => x.index === root)!;
    const s = l.state;
    const look = s ? readLook(s, l.ids) : { effect: null, color: null };
    zones.push({
      index: root,
      name: l.name,
      followers: followers.map((i) => read.find((x) => x.index === i)!.name),
      reachable: Boolean(s),
      on: Boolean(s?.on),
      bri: s?.bri ?? 0,
      ...look,
      hex: look.color ? (COLORS.find((c) => c.key === look.color)?.hex || null) : hex(s?.seg?.[0]?.col?.[0]),
    });
  }
  return {
    zones,
    effects: EFFECTS.map(({ key, name, music }) => ({ key, name, music })),
    colors: COLORS.map(({ key, name, hex }) => ({ key, name, hex })),
  };
}

function zoneHost(index: number, d?: Db): string {
  const l = getMoodSetup(d).lights[index];
  if (!l?.host) throw new MoodError("no such light");
  return l.host;
}

/** A zone on or off: only its leader; WLED sync carries it to the followers. */
export const zonePower = (index: number, on: boolean, d?: Db) => wled(zoneHost(index, d), "/json/state", { on });
export const zoneBrightness = (index: number, bri: number, d?: Db) =>
  wled(zoneHost(index, d), "/json/state", { on: true, bri: Math.round(Math.max(1, Math.min(255, Number(bri) || 1))) });

/** Effect and/or color for a zone. Whatever isn't given stays as it is (or falls back to Solid / Gold). */
export async function zoneLook(index: number, want: { effect?: string; color?: string }, d?: Db): Promise<void> {
  const host = zoneHost(index, d);
  const s = await wled<WledState>(host, "/json/state");
  const ids = new Map<EffectKey, number>();
  for (const e of EFFECTS) ids.set(e.key, await effectId(host, e.key));
  const now = readLook(s, ids);
  const effect = EFFECTS.find((e) => e.key === (want.effect ?? now.effect ?? "solid"));
  if (!effect) throw new MoodError("no such effect");
  let color = COLORS.find((c) => c.key === (want.color ?? now.color ?? "gold"));
  if (!color) throw new MoodError("no such color");
  if (color.key === "rainbow" && !effect.music) color = COLORS.find((c) => c.key === "gold")!; // Solid can't be a rainbow
  const fx = ids.get(effect.key) ?? effect.id;
  const changingFx = s.seg?.[0]?.fx !== fx;
  const seg = (s.seg?.length ? s.seg : [{ id: 0 }]).map((g, i) => ({
    id: g.id ?? i,
    fx,
    ...(changingFx ? { fxdef: true } : {}),
    col: [[...color.rgbw]],
    ...(effect.music ? { pal: color.key === "rainbow" ? PAL_RAINBOW : PAL_COLOR } : {}),
  }));
  await wled(host, "/json/state", { on: true, seg });
}

/** For the setup card: can we reach each one? */
export async function checkSetup(d?: Db): Promise<{ sonos: boolean | null; lights: (boolean | null)[] }> {
  const s = getMoodSetup(d);
  const sonos = s.sonos ? await sonosUid(s.sonos).then(() => true, () => false) : null;
  const lights = await Promise.all(s.lights.map((l) => (l.host ? wled(l.host, "/json/info").then(() => true, () => false) : Promise.resolve(null))));
  return { sonos, lights };
}

/** Forget cached answers (tests, and after the addresses change). */
export function resetMoodCaches() {
  uidCache.clear();
  effectCache.clear();
  favCache = null;
  started = null;
}
