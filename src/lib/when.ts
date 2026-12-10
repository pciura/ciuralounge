const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "today", "yesterday", "3 days ago", or "Dec 6" ("Dec 6, 2025" in another year). Both dates YYYY-MM-DD. */
export function daysAgo(date: string, today: string): string {
  const days = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  const [y, m, dd] = date.split("-").map(Number) as [number, number, number];
  return `${MONTHS[m - 1]} ${dd}${today.slice(0, 4) === String(y) ? "" : `, ${y}`}`;
}
