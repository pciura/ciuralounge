import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import {
  checkSetup,
  cleanHost,
  DEFAULT_LIGHTS,
  favorites,
  getMoodSetup,
  isOurPlaylist,
  lightsStatus,
  moodReady,
  musicControl,
  musicStatus,
  parseTrack,
  playFavorite,
  playsDirect,
  resetMoodCaches,
  saveMoodSetup,
  setVolume,
  zoneBrightness,
  zoneLook,
  zonePower,
  zonesOf,
} from "@/server/mood";
import { startFake, type FakeMood } from "./fake-mood";

let fake: FakeMood;
let db: Db;
beforeAll(async () => {
  fake = await startFake();
});
afterAll(() => fake.close());
beforeEach(() => {
  db = openDb(":memory:").db;
  resetMoodCaches();
});
const setUp = () =>
  saveMoodSetup({ sonos: fake.sonos, lights: DEFAULT_LIGHTS.map((l, i) => ({ name: l.name, host: fake.lights[i] ?? "" })) }, db);

describe("Sound and Lights setup", () => {
  it("starts with Paul's four lights and no addresses, so nothing shows yet", () => {
    expect(getMoodSetup(db).lights.map((l) => l.name)).toEqual(["Bar", "DJ Booth", "DJ Sign", "DJ Verticals"]);
    expect(moodReady(db)).toEqual({ music: false, lights: false });
  });

  it("accepts addresses and local names only", () => {
    expect(cleanHost(" 192.168.1.40 ")).toBe("192.168.1.40");
    expect(cleanHost("http://wled-bar.local/")).toBe("wled-bar.local");
    expect(cleanHost("10.0.0.5:8080")).toBe("10.0.0.5:8080");
    expect(cleanHost("")).toBe("");
    expect(cleanHost("evil host; rm -rf")).toBeNull();
    expect(saveMoodSetup({ sonos: "not an address!", lights: [] }, db)).toHaveProperty("error");
    expect(saveMoodSetup({ sonos: "", lights: [{ name: "", host: "10.0.0.9" }] }, db)).toEqual({ error: "Every light needs a name." });
  });

  it("saves, drops blank rows, and says which ones answer", async () => {
    expect(saveMoodSetup({ sonos: fake.sonos, lights: [{ name: "Bar", host: fake.lights[0]! }, { name: "", host: "" }, { name: "DJ Sign", host: "127.0.0.1:1" }] }, db)).toEqual({ ok: true });
    expect(getMoodSetup(db).lights).toHaveLength(2);
    expect(moodReady(db)).toEqual({ music: true, lights: true });
    expect(await checkSetup(db)).toEqual({ sonos: true, lights: [true, false] });
  });
});

describe("Music on the Sonos", () => {
  it("reads My Sonos favorites, with album art through our server", async () => {
    setUp();
    const favs = await favorites(db);
    expect(favs.map((f) => [f.title, f.kind])).toEqual([
      ["TCCL - PL1", "Sonos Playlist · 104 Songs"],
      ["tccl-pl 2", "Sonos Playlist · 20 Songs"],
      ["TCCL PL4 Panto Xmas", "Sonos Playlist · 5 Songs"],
      ["TCCL - PL5", "Apple Music Playlist"],
      ["TCCL-PL8", "Apple Music Radio"],
    ]); // Dinner Party and "Old TCCL - PL1" stay hidden; the TCCL - PL1 favorite is a duplicate of the playlist
    expect(favs[4]!.uri).toBe("x-sonosapi-radio:ra.jazz?sid=204&flags=8300&sn=3");
    expect(favs[4]!.meta.startsWith("<DIDL-Lite")).toBe(true);
    expect(favs[4]!.art).toBe(`/api/mood/art?p=${encodeURIComponent("/getaa?s=1&u=FV%3A2%2F3")}`);
  });

  it("plays a My Sonos favorite through the queue and shows the song", async () => {
    setUp();
    await favorites(db);
    fake.calls.length = 0;
    await playFavorite("FV:2/1", db);
    expect(fake.calls.map((c) => c.action)).toEqual(["RemoveAllTracksFromQueue", "AddURIToQueue", "SetAVTransportURI", "Play"]);
    expect(fake.calls[1]!.args.EnqueuedURIMetaData).toContain("<dc:title>TCCL - PL5</dc:title>");
    expect(fake.calls[2]!.args.CurrentURI).toBe("x-rincon-queue:RINCON_000E58A0B1C201400#0");
    const s = await musicStatus(db);
    expect(s).toMatchObject({ state: "playing", from: "TCCL - PL5", fromId: "FV:2/1", volume: 25 });
    expect(s.track).toMatchObject({ title: "Fly Me to the Moon", artist: "Frank Sinatra" });
  });

  it("shows only playlists whose name starts with TCCL - PL and a number, and plays one through the queue", async () => {
    setUp();
    expect(isOurPlaylist("TCCL - PL1")).toBe(true);
    expect(isOurPlaylist("tccl-pl 12")).toBe(true);
    expect(isOurPlaylist("TCCL - PL")).toBe(false);
    expect(isOurPlaylist("Dinner Party")).toBe(false);
    expect(isOurPlaylist("TCCL - PL1 Easy")).toBe(true);
    expect(isOurPlaylist("TCCL - PL3 Xmas")).toBe(true);
    expect(isOurPlaylist("TCCL PL4 Panto Xmas")).toBe(true);
    expect(isOurPlaylist("Old TCCL - PL1")).toBe(false);
    expect(isOurPlaylist("TCCL - PLAY")).toBe(false);
    fake.calls.length = 0;
    await playFavorite("SQ:3", db);
    expect(fake.calls.map((c) => c.action)).toEqual(["Browse", "Browse", "RemoveAllTracksFromQueue", "AddURIToQueue", "SetAVTransportURI", "Play"]);
    const add = fake.calls[3]!.args;
    expect(add.EnqueuedURI).toBe("file:///jffs/settings/savedqueues.rsq#3");
    expect(add.EnqueuedURIMetaData).toContain('<item id="SQ:3"');
    expect((await musicStatus(db)).from).toBe("TCCL - PL1");
  });

  it("plays radio straight away", async () => {
    setUp();
    await favorites(db);
    fake.calls.length = 0;
    await playFavorite("FV:2/3", db);
    expect(fake.calls.map((c) => c.action)).toEqual(["SetAVTransportURI", "Play"]);
    expect(playsDirect("x-sonosapi-radio:ra.jazz")).toBe(true);
    expect(playsDirect("x-rincon-cpcontainer:abc")).toBe(false);
  });

  it("pauses, skips and sets the volume", async () => {
    setUp();
    await playFavorite("FV:2/1", db);
    await musicControl("next", db);
    expect((await musicStatus(db)).track?.title).toBe("Feeling Good");
    await musicControl("pause", db);
    await setVolume(140, db);
    const s = await musicStatus(db);
    expect(s.state).toBe("paused");
    expect(s.volume).toBe(100);
  });

  it("says when the Sonos can't be reached", async () => {
    saveMoodSetup({ sonos: "127.0.0.1:1", lights: [] }, db);
    await expect(musicStatus(db)).rejects.toThrow("unreachable");
  });

  it("reads radio song names from the stream", () => {
    const didl = `<DIDL-Lite><item><dc:title>x-sonosapi-stream:s123</dc:title><r:streamContent>Nina Simone - Feeling Good</r:streamContent></item></DIDL-Lite>`;
    expect(parseTrack(didl)).toEqual({ title: "Feeling Good", artist: "Nina Simone", album: "", art: null });
    expect(parseTrack("NOT_IMPLEMENTED")).toBeNull();
  });
});

describe("Bar lights (WLED)", () => {
  it("groups the lights the way WLED sync does: Bar and DJ Sign follow the DJ Booth, DJ Verticals is on its own", async () => {
    setUp();
    const { zones, effects, colors } = await lightsStatus(db);
    expect(zones.map((z) => [z.name, z.followers])).toEqual([
      ["DJ Booth", ["Bar", "DJ Sign"]],
      ["DJ Verticals", []],
    ]);
    expect(zones[0]).toMatchObject({ index: 1, reachable: true, on: true, effect: "solid", color: "gold" });
    expect(zones[1]).toMatchObject({ index: 3, on: false, effect: "noisemeter", color: "rainbow", hex: null });
    expect(effects.map((e) => e.name)).toEqual(["Solid", "Gravimeter", "Noisemeter", "Ripple Peak"]);
    expect(colors).toHaveLength(10);
  });

  it("works out followers from the sync groups alone", () => {
    const st = (send: boolean, recv: boolean, sgrp: number, rgrp: number) => ({ udpn: { send, recv, sgrp, rgrp } });
    const z = zonesOf([
      { index: 0, state: st(false, true, 0, 2) },
      { index: 1, state: st(true, false, 2, 0) },
      { index: 2, state: st(true, true, 0, 2) }, // sends, but on no group
      { index: 3, state: st(false, true, 1, 1) }, // nobody sends on group 1
      { index: 4, state: null }, // can't reach it
    ]);
    expect([...z.entries()]).toEqual([
      [1, [0, 2]],
      [3, []],
      [4, []],
    ]);
  });

  it("switches, dims and colors a zone through its leader only; the followers come along by sync", async () => {
    setUp();
    fake.wled.forEach((w) => (w.posts.length = 0));
    await zonePower(1, false, db);
    expect(fake.wled.slice(0, 3).map((w) => w.on)).toEqual([false, false, false]);
    expect(fake.wled[0]!.posts).toEqual([]); // the app never talks to Bar directly
    await zoneBrightness(1, 90, db);
    expect(fake.wled.slice(0, 3).map((w) => [w.on, w.bri])).toEqual([[true, 90], [true, 90], [true, 90]]);
    await zoneLook(1, { color: "blue" }, db);
    expect(fake.wled[1]!.seg.map((g) => [g.fx, g.col[0]])).toEqual([[0, [0, 40, 255, 0]], [0, [0, 40, 255, 0]]]); // both Booth segments
    expect(fake.wled[0]!.seg[0]!.col[0]).toEqual([0, 40, 255, 0]);
    expect(fake.wled[3]!.on).toBe(false); // the Verticals stay out of it
  });

  it("picks a music effect by name and keeps the color; rainbow only for music", async () => {
    setUp();
    await zoneLook(1, { color: "purple" }, db);
    await zoneLook(1, { effect: "gravimeter" }, db);
    const last = fake.wled[1]!.posts.at(-1) as { seg: { fx: number; pal: number; fxdef?: boolean; col: number[][] }[] };
    expect(last.seg[0]).toMatchObject({ fx: 133, pal: 2, fxdef: true, col: [[140, 0, 255, 0]] });
    expect((await lightsStatus(db)).zones[0]).toMatchObject({ effect: "gravimeter", color: "purple", hex: "#9b3dff" });
    await zoneLook(1, { color: "rainbow" }, db);
    expect((await lightsStatus(db)).zones[0]).toMatchObject({ effect: "gravimeter", color: "rainbow" });
    await zoneLook(1, { effect: "solid" }, db);
    expect((await lightsStatus(db)).zones[0]).toMatchObject({ effect: "solid", color: "gold" });
    await expect(zoneLook(1, { effect: "strobe" }, db)).rejects.toThrow("no such effect");
  });

  it("changes the DJ Verticals on their own", async () => {
    setUp();
    fake.wled.forEach((w) => (w.posts.length = 0));
    await zoneLook(3, { color: "teal" }, db);
    expect(fake.wled[3]).toMatchObject({ on: true });
    expect(fake.wled[3]!.seg.every((g) => g.fx === 137 && g.pal === 2)).toBe(true);
    expect(fake.wled[1]!.posts).toEqual([]);
  });

  it("marks a light it can't reach, and keeps the rest working", async () => {
    saveMoodSetup({ sonos: "", lights: [{ name: "Bar", host: fake.lights[3]! }, { name: "Gone", host: "127.0.0.1:1" }] }, db);
    const s = await lightsStatus(db);
    expect(s.zones.map((z) => [z.name, z.reachable])).toEqual([
      ["Bar", true],
      ["Gone", false],
    ]);
    await expect(zonePower(0, true, db)).resolves.toBeDefined();
    await expect(zonePower(1, true, db)).rejects.toThrow("unreachable");
  });
});
