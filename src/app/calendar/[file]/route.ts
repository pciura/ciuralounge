import { batchCalendar } from "@/lib/ics";
import { batchesWithDates, calendarToken } from "@/server/prep";

export const dynamic = "force-dynamic";

/** The private batch calendar: /calendar/<token>.ics (subscribed to on the iPhone). */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = (await params).file;
  const token = calendarToken();
  if (file !== `${token}.ics`) return new Response("Not found", { status: 404 });
  const base = (process.env.APP_URL || new URL(req.url).origin).replace(/\/$/, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  return new Response(batchCalendar(batchesWithDates(), base, stamp), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" },
  });
}
