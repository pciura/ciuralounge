import { exportAll } from "@/server/export";
import { today } from "@/server/today";

export const dynamic = "force-dynamic";

/** Downloads everything as one JSON file. */
export function GET() {
  return new Response(JSON.stringify(exportAll(), null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="cocktail-lounge-${today()}.json"`,
      "cache-control": "no-store",
    },
  });
}
