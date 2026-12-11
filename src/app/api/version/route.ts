export const dynamic = "force-dynamic";

/** Which build the server is running; the phone reloads itself when it differs from its own. */
export function GET() {
  return Response.json({ build: process.env.BUILD_STAMP ?? "" }, { headers: { "Cache-Control": "no-store" } });
}
