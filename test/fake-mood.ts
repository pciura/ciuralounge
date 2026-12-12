import http from "node:http";
import type { AddressInfo } from "node:net";

/**
 * A pretend Sonos speaker and pretend WLED controllers, close enough to the real ones for tests and screenshots.
 * Run on its own: node --experimental-strip-types test/fake-mood.ts  (prints the addresses)
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const NS = `xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" xmlns:r="urn:schemas-rinconnetworks-com:metadata-1-0/" xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/"`;

type Fav = { id: string; title: string; kind: string; uri: string; songs: [string, string][] };
export const FAVS: Fav[] = [
  { id: "FV:2/1", title: "TCCL - PL5", kind: "Apple Music Playlist", uri: "x-rincon-cpcontainer:1006206cplaylist%3apl.bar?sid=204&flags=8300&sn=3", songs: [["Fly Me to the Moon", "Frank Sinatra"], ["Feeling Good", "Nina Simone"]] },
  { id: "FV:2/2", title: "TCCL - PL1", kind: "Apple Music Playlist", uri: "x-rincon-cpcontainer:1006206cplaylist%3apl.jazz?sid=204&flags=8300&sn=3", songs: [["So What", "Miles Davis"]] },
  { id: "FV:2/3", title: "TCCL-PL8", kind: "Apple Music Radio", uri: "x-sonosapi-radio:ra.jazz?sid=204&flags=8300&sn=3", songs: [["Take Five", "Dave Brubeck"]] },
];

export const PLAYLISTS = [
  { id: "SQ:7", title: "Dinner Party", n: 12 },
  { id: "SQ:3", title: "TCCL - PL1", n: 104 },
  { id: "SQ:9", title: "tccl-pl 2", n: 20 },
  { id: "SQ:10", title: "TCCL PL4 Panto Xmas", n: 5 },
  { id: "SQ:11", title: "Old TCCL - PL1", n: 8 },
];
const sqDidl = () =>
  `<DIDL-Lite ${NS}>` +
  PLAYLISTS.map(
    (p) =>
      `<container id="${p.id}" parentID="SQ:" restricted="true" childCount="${p.n}"><dc:title>${esc(p.title)}</dc:title><res protocolInfo="file:*:audio/mpegurl:*">file:///jffs/settings/savedqueues.rsq#${p.id.slice(3)}</res><upnp:class>object.container.playlistContainer</upnp:class></container>`,
  ).join("") +
  `</DIDL-Lite>`;
const resMD = (f: Fav) => `<DIDL-Lite ${NS}><item id="${f.id}" parentID="0" restricted="true"><dc:title>${esc(f.title)}</dc:title><upnp:class>object.container.playlistContainer</upnp:class><desc id="cdudn" nameSpace="urn:schemas-rinconnetworks-com:metadata-1-0/">SA_RINCON52231_X_#Svc52231-0-Token</desc></item></DIDL-Lite>`;
const favDidl = () =>
  `<DIDL-Lite ${NS}>` +
  FAVS.map(
    (f) =>
      `<item id="${f.id}" parentID="FV:2" restricted="false"><dc:title>${esc(f.title)}</dc:title><upnp:class>object.itemobject.item.sonos-favorite</upnp:class><res protocolInfo="sonos.com-http:*:audio/mp4:*">${esc(f.uri)}</res><upnp:albumArtURI>/getaa?s=1&amp;u=${encodeURIComponent(f.id)}</upnp:albumArtURI><r:type>instantPlay</r:type><r:description>${esc(f.kind)}</r:description><r:resMD>${esc(resMD(f))}</r:resMD></item>`,
  ).join("") +
  `</DIDL-Lite>`;
const trackDidl = (title: string, artist: string, album: string) =>
  `<DIDL-Lite ${NS}><item id="-1" parentID="-1" restricted="true"><res protocolInfo="sonos.com-http:*:audio/mp4:*">x-sonos-http:song.mp4</res><upnp:albumArtURI>/getaa?s=1&amp;u=song</upnp:albumArtURI><upnp:class>object.item.audioItem.musicTrack</upnp:class><dc:title>${esc(title)}</dc:title><dc:creator>${esc(artist)}</dc:creator><upnp:album>${esc(album)}</upnp:album></item></DIDL-Lite>`;

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8sOFZPQAG4AKWb8nB5wAAAABJRU5ErkJggg==", "base64");

type FakeSeg = { id: number; fx: number; pal: number; col: number[][] };
export type FakeLight = {
  on: boolean;
  bri: number;
  seg: FakeSeg[];
  udpn: { send: boolean; recv: boolean; sgrp: number; rgrp: number };
  posts: Record<string, unknown>[];
};

export type FakeMood = {
  sonos: string;
  lights: string[];
  calls: { action: string; args: Record<string, string> }[];
  wled: FakeLight[];
  sonosState: { state: string; volume: number; queue: string | null; current: string | null; fav: Fav | null; song: number };
  close: () => Promise<void>;
};

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((ok) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => ok(b));
  });
}
const listen = (srv: http.Server) => new Promise<number>((ok) => srv.listen(0, "127.0.0.1", () => ok((srv.address() as AddressInfo).port)));
const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

export async function startFake(lightCount = 4): Promise<FakeMood> {
  const calls: FakeMood["calls"] = [];
  const st: FakeMood["sonosState"] = { state: "STOPPED", volume: 25, queue: null, current: null, fav: null, song: 0 };

  const sonos = http.createServer(async (req, res) => {
    const url = req.url ?? "";
    if (req.method === "GET" && url === "/xml/device_description.xml") {
      res.writeHead(200, { "Content-Type": "text/xml" });
      return res.end(`<?xml version="1.0"?><root><device><UDN>uuid:RINCON_000E58A0B1C201400</UDN></device></root>`);
    }
    if (req.method === "GET" && url.startsWith("/getaa?")) {
      res.writeHead(200, { "Content-Type": "image/png" });
      return res.end(PNG);
    }
    const action = /#(\w+)"?$/.exec(String(req.headers.soapaction ?? ""))?.[1] ?? "";
    const body = await readBody(req);
    const args: Record<string, string> = {};
    const inner = /<u:\w+[^>]*>([\s\S]*)<\/u:\w+>/.exec(body)?.[1] ?? "";
    for (const m of inner.matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)) args[m[1] ?? ""] = unesc(m[2] ?? "");
    for (const m of inner.matchAll(/<(\w+)\/>/g)) args[m[1] ?? ""] = "";
    calls.push({ action, args });
    let out = "";
    switch (action) {
      case "GetTransportInfo":
        out = `<CurrentTransportState>${st.state}</CurrentTransportState>`;
        break;
      case "GetPositionInfo": {
        const song = st.fav?.songs[st.song % st.fav.songs.length];
        out = `<Track>1</Track><TrackMetaData>${song ? esc(trackDidl(song[0], song[1], st.fav?.title ?? "")) : "NOT_IMPLEMENTED"}</TrackMetaData>`;
        break;
      }
      case "GetMediaInfo":
        out = `<CurrentURI>${esc(st.current ?? "")}</CurrentURI><CurrentURIMetaData></CurrentURIMetaData>`;
        break;
      case "GetVolume":
        out = `<CurrentVolume>${st.volume}</CurrentVolume>`;
        break;
      case "SetVolume":
        st.volume = Number(args.DesiredVolume);
        break;
      case "Browse":
        out = args.ObjectID === "SQ:" ? `<Result>${esc(sqDidl())}</Result>` : `<Result>${esc(favDidl())}</Result><NumberReturned>${FAVS.length}</NumberReturned>`;
        break;
      case "RemoveAllTracksFromQueue":
        st.queue = null;
        break;
      case "AddURIToQueue":
        st.queue = args.EnqueuedURI ?? null;
        break;
      case "SetAVTransportURI": {
        st.current = args.CurrentURI ?? null;
        const uri = st.current?.startsWith("x-rincon-queue:") ? st.queue : st.current;
        const pl = PLAYLISTS.find((p) => `file:///jffs/settings/savedqueues.rsq#${p.id.slice(3)}` === uri);
        st.fav = FAVS.find((f) => f.uri === uri) ?? (pl ? { id: pl.id, title: pl.title, kind: "", uri: uri ?? "", songs: [["Last Word", "Bar Band"]] } : null);
        st.song = 0;
        st.state = "STOPPED";
        break;
      }
      case "Play":
        st.state = "PLAYING";
        break;
      case "Pause":
        st.state = "PAUSED_PLAYBACK";
        break;
      case "Next":
        st.song++;
        break;
      case "Previous":
        st.song = Math.max(0, st.song - 1);
        break;
      default:
        res.writeHead(500);
        return res.end("<errorCode>401</errorCode>");
    }
    res.writeHead(200, { "Content-Type": "text/xml" });
    res.end(`<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><u:${action}Response>${out}</u:${action}Response></s:Body></s:Envelope>`);
  });

  // Like Paul's bar: Bar and DJ Sign listen to sync group 2, the DJ Booth sends on it, DJ Verticals is on group 1 alone.
  // Effect list with our three music effects moved up one place, to prove the app looks them up by name.
  const effects = Array.from({ length: 150 }, (_, i) => `Effect ${i}`);
  effects[0] = "Solid";
  effects[133] = "Gravimeter";
  effects[137] = "Noisemeter";
  effects[149] = "Ripple Peak";
  const sync = [
    { send: false, recv: true, sgrp: 0, rgrp: 2 },
    { send: true, recv: false, sgrp: 2, rgrp: 0 },
    { send: true, recv: true, sgrp: 0, rgrp: 2 },
    { send: false, recv: true, sgrp: 1, rgrp: 1 },
  ];
  const wled: FakeMood["wled"] = [];
  const wservers: http.Server[] = [];
  const apply = (s: FakeLight, b: { on?: boolean; bri?: number; seg?: (Partial<FakeSeg> & { id?: number })[] }) => {
    if (typeof b.on === "boolean") s.on = b.on;
    if (typeof b.bri === "number") s.bri = b.bri;
    for (const g of b.seg ?? []) {
      const t = s.seg.find((x) => x.id === g.id) ?? (g.id === undefined ? s.seg[0] : undefined);
      if (!t) continue;
      if (typeof g.fx === "number") t.fx = g.fx;
      if (typeof g.pal === "number") t.pal = g.pal;
      if (g.col) t.col = g.col;
    }
  };
  for (let i = 0; i < lightCount; i++) {
    const s: FakeLight = {
      on: i < 3,
      bri: 160,
      seg: i === 1 || i === 3 ? [0, 1].map((id) => ({ id, fx: 0, pal: 0, col: [[255, 160, 0, 0]] })) : [{ id: 0, fx: 0, pal: 0, col: [[255, 160, 0, 0]] }],
      udpn: { ...(sync[i] ?? { send: false, recv: false, sgrp: 0, rgrp: 0 }) },
      posts: [],
    };
    if (i === 3) s.seg.forEach((g) => Object.assign(g, { fx: 137, pal: 11 })); // Noisemeter in rainbow
    wled.push(s);
    wservers.push(
      http.createServer(async (req, res) => {
        res.setHeader("Content-Type", "application/json");
        if (req.url === "/json/info") return res.end(JSON.stringify({ name: `WLED-${i}`, ver: "16.0.1" }));
        if (req.url === "/json/eff") return res.end(JSON.stringify(effects));
        if (req.url === "/json/state") {
          if (req.method === "POST") {
            const b = JSON.parse(await readBody(req)) as Parameters<typeof apply>[1];
            s.posts.push(b);
            apply(s, b);
            // WLED sync: what the sender's main segment does reaches everyone listening on its group.
            if (s.udpn.send && s.udpn.sgrp)
              for (const f of wled)
                if (f !== s && f.udpn.recv && f.udpn.rgrp & s.udpn.sgrp) {
                  const m = s.seg[0]!;
                  apply(f, { on: s.on, bri: s.bri, seg: f.seg.map((g) => ({ id: g.id, fx: m.fx, pal: m.pal, col: m.col })) });
                }
            return res.end(JSON.stringify({ success: true }));
          }
          return res.end(JSON.stringify({ on: s.on, bri: s.bri, seg: s.seg, udpn: s.udpn }));
        }
        res.statusCode = 404;
        res.end("{}");
      }),
    );
  }
  const sp = await listen(sonos);
  const lp = await Promise.all(wservers.map(listen));
  return {
    sonos: `127.0.0.1:${sp}`,
    lights: lp.map((p) => `127.0.0.1:${p}`),
    calls,
    wled,
    sonosState: st,
    close: async () => {
      await Promise.all([sonos, ...wservers].map((s) => new Promise((ok) => s.close(ok))));
    },
  };
}

if (process.argv[1]?.endsWith("fake-mood.ts")) {
  void startFake().then((f) => console.log(JSON.stringify({ sonos: f.sonos, lights: f.lights })));
}
