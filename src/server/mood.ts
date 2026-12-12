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
 * WLED: each controller's JSON API (/json/state, /presets.json). "Looks" are WLED presets with the same name.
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

/** Only our own Sonos playlists show in the app: named "TCCL - PL" and a number (Paul, 2026-12-12). Spacing and case don't matter. */
const OUR_PLAYLIST = /^\s*TCCL\s*-?\s*PL\s*(\d+)\s*$/i;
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
  // Only our own "TCCL - PL<n>" lists (Paul, 2026-12-12): Sonos playlists first, then My Sonos favorites with that name.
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

type WledState = { on?: boolean; bri?: number; ps?: number; seg?: { col?: number[][] }[] };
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

/** Preset names per controller, from /presets.json (cached for a minute). */
const presetCache = new Map<string, { at: number; byName: Map<string, number> }>();
export function presetNames(json: Record<string, { n?: string } | undefined>): Map<string, number> {
  const byName = new Map<string, number>();
  for (const [id, p] of Object.entries(json)) {
    const n = Number(id);
    const name = p?.n?.trim();
    if (n > 0 && name && !byName.has(name)) byName.set(name, n);
  }
  return byName;
}
async function presets(host: string): Promise<Map<string, number>> {
  const hit = presetCache.get(host);
  if (hit && Date.now() - hit.at < 60_000) return hit.byName;
  let byName = new Map<string, number>();
  try {
    byName = presetNames(await wled<Record<string, { n?: string }>>(host, "/presets.json"));
  } catch {
    /* no presets saved yet */
  }
  presetCache.set(host, { at: Date.now(), byName });
  return byName;
}

export type LightStatus = { index: number; name: string; reachable: boolean; on: boolean; bri: number; color: string | null; look: string | null };
export type LightsStatus = { lights: LightStatus[]; looks: string[]; look: string | null; anyOn: boolean; bri: number };

const hex = (c?: number[]) => (c && c.length >= 3 ? "#" + c.slice(0, 3).map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, "0")).join("") : null);

export async function lightsStatus(d?: Db): Promise<LightsStatus> {
  const all = getMoodSetup(d).lights.map((l, index) => ({ ...l, index })).filter((l) => l.host);
  const lights = await Promise.all(
    all.map(async (l): Promise<LightStatus> => {
      try {
        const [s, p] = await Promise.all([wled<WledState>(l.host, "/json/state"), presets(l.host)]);
        const look = [...p.entries()].find(([, id]) => id === s.ps)?.[0] ?? null;
        return { index: l.index, name: l.name, reachable: true, on: Boolean(s.on), bri: s.bri ?? 0, color: hex(s.seg?.[0]?.col?.[0]), look };
      } catch {
        return { index: l.index, name: l.name, reachable: false, on: false, bri: 0, color: null, look: null };
      }
    }),
  );
  const looks: string[] = [];
  for (const l of all) for (const name of (presetCache.get(l.host)?.byName ?? new Map()).keys()) if (!looks.includes(name)) looks.push(name);
  const on = lights.filter((l) => l.on);
  const lookSet = new Set(on.map((l) => l.look));
  return {
    lights,
    looks,
    look: on.length && lookSet.size === 1 ? ([...lookSet][0] ?? null) : null,
    anyOn: on.length > 0,
    bri: on.length ? Math.round(on.reduce((a, l) => a + l.bri, 0) / on.length) : lights.find((l) => l.reachable)?.bri ?? 128,
  };
}

const lightHosts = (d?: Db) => getMoodSetup(d).lights.filter((l) => l.host);

/** Every light at once. Lights that can't be reached are skipped. */
async function eachLight(d: Db | undefined, body: (host: string) => Promise<unknown>) {
  const res = await Promise.allSettled(lightHosts(d).map((l) => body(l.host)));
  if (res.length && res.every((r) => r.status === "rejected")) throw new MoodError("unreachable");
}

export const allLights = (on: boolean, d?: Db) => eachLight(d, (h) => wled(h, "/json/state", { on }));
export const lightsBrightness = (bri: number, d?: Db) =>
  eachLight(d, (h) => wled(h, "/json/state", { bri: Math.round(Math.max(1, Math.min(255, Number(bri) || 1))) }));

export async function oneLight(index: number, on: boolean, d?: Db): Promise<void> {
  const l = getMoodSetup(d).lights[index];
  if (!l?.host) throw new MoodError("no such light");
  await wled(l.host, "/json/state", { on });
}

/** A look is a WLED preset with this name; each controller that has it switches to it. */
export async function applyLook(name: string, d?: Db): Promise<void> {
  const hosts = lightHosts(d).map((l) => l.host);
  const targets: [string, number][] = [];
  for (const h of hosts) {
    const id = (await presets(h).catch(() => new Map<string, number>())).get(name);
    if (id) targets.push([h, id]);
  }
  if (!targets.length) throw new MoodError("look not found");
  await Promise.allSettled(targets.map(([h, id]) => wled(h, "/json/state", { on: true, ps: id })));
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
  presetCache.clear();
  favCache = null;
  started = null;
}
