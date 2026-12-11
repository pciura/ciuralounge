import { currentPerson } from "@/server/people";
import { fetchArt } from "@/server/mood";

export const dynamic = "force-dynamic";

/** Album art from the Sonos, which the phone can't reach itself. */
export async function GET(req: Request) {
  if (!(await currentPerson())) return new Response(null, { status: 401 });
  const p = new URL(req.url).searchParams.get("p") ?? "";
  const r = await fetchArt(p);
  if (!r) return new Response(null, { status: 404 });
  const type = r.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) return new Response(null, { status: 404 });
  return new Response(r.body, { headers: { "Content-Type": type, "Cache-Control": "private, max-age=86400" } });
}
