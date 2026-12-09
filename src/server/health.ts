import { getDb } from "./db";

/** True when the database answers. Used by the Docker health check. */
export function checkHealth(): { ok: boolean } {
  try {
    const { sqlite } = getDb();
    sqlite.prepare("select 1").get();
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
