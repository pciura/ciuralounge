import { currentPerson } from "@/server/people";
import {
  favorites,
  lightsStatus,
  moodReady,
  MoodError,
  musicControl,
  musicStatus,
  playFavorite,
  setVolume,
  zoneBrightness,
  zoneLook,
  zonePower,
} from "@/server/mood";

export const dynamic = "force-dynamic";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const problem = (e: unknown) => (e instanceof MoodError ? e.message : "failed");

/** Set the Mood: what's playing and which lights are on. ?part=music|favorites|lights */
export async function GET(req: Request) {
  if (!(await currentPerson())) return json({ error: "who" }, 401);
  const part = new URL(req.url).searchParams.get("part");
  const ready = moodReady();
  try {
    if (part === "music") return json(ready.music ? { music: await musicStatus() } : { music: null });
    if (part === "favorites") return json(ready.music ? { favorites: (await favorites()).map(({ id, title, kind, art }) => ({ id, title, kind, art })) } : { favorites: [] });
    if (part === "lights") return json(ready.lights ? { lights: await lightsStatus() } : { lights: null });
    return json({ ready });
  } catch (e) {
    return json({ error: problem(e) }, 502);
  }
}

type Body = { do?: string; value?: unknown; index?: unknown; effect?: unknown; color?: unknown };

export async function POST(req: Request) {
  if (!(await currentPerson())) return json({ error: "who" }, 401);
  let b: Body;
  try {
    b = (await req.json()) as Body;
  } catch {
    return json({ error: "bad request" }, 400);
  }
  try {
    switch (b.do) {
      case "play":
      case "pause":
      case "next":
      case "previous":
        await musicControl(b.do);
        break;
      case "volume":
        await setVolume(Number(b.value));
        break;
      case "favorite":
        await playFavorite(String(b.value ?? ""));
        break;
      case "light":
        await zonePower(Number(b.index), Boolean(b.value));
        break;
      case "brightness":
        await zoneBrightness(Number(b.index), Number(b.value));
        break;
      case "look":
        await zoneLook(Number(b.index), {
          effect: typeof b.effect === "string" ? b.effect : undefined,
          color: typeof b.color === "string" ? b.color : undefined,
        });
        break;
      default:
        return json({ error: "bad request" }, 400);
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: problem(e) }, 502);
  }
}
