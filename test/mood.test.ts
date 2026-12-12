import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/server/db";
import {
  allLights,
  applyLook,
  checkSetup,
  cleanHost,
  DEFAULT_LIGHTS,
  favorites,
  getMoodSetup,
  isOurPlaylist,
  lightsBrightness,
  lightsStatus,
  moodReady,
  musicControl,
  musicStatus,
  oneLight,
  parseTrack,
  playFavorite,
  playsDirect,
  resetMoodCaches,
  saveMoodSetup,
  setVolume,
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
      ["TCCL - PL5", "Apple Music Playlist"],
      ["TCCL-PL8", "Apple Music Radio"],
    ]); // Dinner Party and "TCCL - PL1 old" stay hidden; the TCCL - PL1 favorite is a duplicate of the playlist
    expect(favs[3]!.uri).toBe("x-sonosapi-radio:ra.jazz?sid=204&flags=8300&sn=3");
    expect(favs[3]!.meta.startsWith("<DIDL-Lite")).toBe(true);
    expect(favs[3]!.art).toBe(`/api/mood/art?p=${encodeURIComponent("/getaa?s=1&u=FV%3A2%2F3")}`);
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

  it("shows only our TCCL - PL playlists, and plays one through the queue", async () => {
    setUp();
    expect(isOurPlaylist("TCCL - PL1")).toBe(true);
    expect(isOurPlaylist("tccl-pl 12")).toBe(true);
    expect(isOurPlaylist("TCCL - PL")).toBe(false);
    expect(isOurPlaylist("Dinner Party")).toBe(false);
    expect(isOurPlaylist("TCCL - PL1 old")).toBe(false);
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
  it("shows each light, the looks they share, and how many are on", async () => {
    setUp();
    const s = await lightsStatus(db);
    expect(s.lights.map((l) => [l.name, l.on])).toEqual([
      ["Bar", true],
      ["DJ Booth", true],
      ["DJ Sign", true],
      ["DJ Verticals", false],
    ]);
    expect(s.looks).toEqual(["Gold Glow", "Candlelight", "Tiki Night", "Party"]);
    expect(s.look).toBe("Gold Glow");
    expect(s.lights[0]!.color).toBe("#e8a84c");
  });

  it("switches all, one, brightness, and a look on every light that has it", async () => {
    setUp();
    await allLights(false, db);
    expect(fake.wled.every((w) => !w.on)).toBe(true);
    await oneLight(3, true, db);
    expect(fake.wled[3]!.on).toBe(true);
    await lightsBrightness(90, db);
    expect(fake.wled.map((w) => w.bri)).toEqual([90, 90, 90, 90]);
    await applyLook("Party", db);
    expect(fake.wled.slice(0, 3).map((w) => w.ps)).toEqual([4, 4, 4]);
    expect(fake.wled[3]!.posts.some((p) => "ps" in p)).toBe(false); // DJ Verticals has no Party preset
    expect((await lightsStatus(db)).lights[0]!.look).toBe("Party");
  });

  it("marks a light it can't reach, and keeps the rest working", async () => {
    saveMoodSetup({ sonos: "", lights: [{ name: "Bar", host: fake.lights[0]! }, { name: "Gone", host: "127.0.0.1:1" }] }, db);
    const s = await lightsStatus(db);
    expect(s.lights.map((l) => l.reachable)).toEqual([true, false]);
    await expect(allLights(true, db)).resolves.toBeUndefined();
  });
});
