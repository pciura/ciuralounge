import { addDays, shortDate } from "./prep-scale";

/** Escapes text for an iCalendar property value. */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const ymd = (iso: string) => iso.replace(/-/g, "");

/** Folds lines longer than 75 octets, as the iCalendar format requires. */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 75) {
    let cut = 74;
    while (Buffer.byteLength(rest.slice(0, cut)) > 74) cut--;
    out.push(rest.slice(0, cut));
    rest = " " + rest.slice(cut);
  }
  out.push(rest);
  return out.join("\r\n");
}

/**
 * A calendar of "fresh batch due" days: one all-day event on each batch's last good day,
 * with alerts at 5 pm the evening before and 9 am on the day.
 */
export function batchCalendar(
  batches: { slug: string; name: string; madeOn: string; keepsDays: number }[],
  baseUrl: string,
  stamp: string,
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ciura Lounge//Batches//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Cocktail Lounge",
    "X-WR-CALDESC:When our house syrups and juices need a fresh batch",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const b of batches) {
    const useBy = addDays(b.madeOn, b.keepsDays);
    const url = `${baseUrl}/recipes/prep/${b.slug}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${b.slug}-${ymd(b.madeOn)}@ciuralounge`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(useBy)}`,
      `DTEND;VALUE=DATE:${ymd(addDays(useBy, 1))}`,
      `SUMMARY:${esc(`Fresh batch: ${b.name}`)}`,
      `DESCRIPTION:${esc(`Made ${shortDate(b.madeOn)}. Last good day today: time to make a fresh batch.\n${url}`)}`,
      `URL:${url}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(`${b.name} is good until tomorrow`)}`,
      "TRIGGER:-PT7H",
      "END:VALARM",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(`Make a fresh batch of ${b.name}`)}`,
      "TRIGGER:PT9H",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
