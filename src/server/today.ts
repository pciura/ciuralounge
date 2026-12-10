/** Today's date (YYYY-MM-DD) in the household's time zone (TZ, default New York). */
export function today(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: process.env.TZ || "America/New_York" });
}
