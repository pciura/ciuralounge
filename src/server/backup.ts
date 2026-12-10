import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { dataDir, getDb, type Db } from "./db";
import { settings } from "./db/schema";
import { photosDir } from "./photos";
import { today } from "./today";

/** How many nightly copies of the database to keep in each place. */
export const KEEP_NIGHTS = 14;

/**
 * Where backups go: always /data/backups (fast restores, same disk), plus BACKUP_DIR
 * when set (e.g. the NAS share mounted at /backups), which survives a server disk failure.
 */
export function backupTargets(): string[] {
  const extra = process.env.BACKUP_DIR?.trim();
  return [path.join(dataDir(), "backups"), ...(extra ? [extra] : [])];
}

const getSetting = (db: Db, key: string) => db.select().from(settings).where(eq(settings.key, key)).get()?.value ?? null;
const setSetting = (db: Db, key: string, value: string) =>
  db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } }).run();

export type BackupStatus = { lastAt: string | null; lastBytes: number | null; error: string | null; targets: number };

export function backupStatus(d?: Db): BackupStatus {
  const db = d ?? getDb().db;
  const bytes = getSetting(db, "backup_bytes");
  return {
    lastAt: getSetting(db, "backup_at"),
    lastBytes: bytes ? Number(bytes) : null,
    error: getSetting(db, "backup_error") || null,
    targets: backupTargets().length,
  };
}

/** Copies photo files the backup doesn't have yet. Photos never change once stored (new photo = new key). */
async function copyNewPhotos(to: string): Promise<number> {
  await fs.mkdir(to, { recursive: true });
  let names: string[] = [];
  try {
    names = await fs.readdir(photosDir());
  } catch {
    return 0;
  }
  const have = new Set(await fs.readdir(to));
  let copied = 0;
  for (const n of names) {
    if (have.has(n) || !n.endsWith(".webp")) continue;
    await fs.copyFile(path.join(photosDir(), n), path.join(to, n));
    copied++;
  }
  return copied;
}

/** Drops the oldest nightly database copies past KEEP_NIGHTS. */
async function prune(dir: string) {
  const files = (await fs.readdir(dir)).filter((f) => /^cocktails-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  for (const f of files.slice(0, Math.max(0, files.length - KEEP_NIGHTS))) await fs.rm(path.join(dir, f), { force: true });
}

/**
 * One backup: a consistent copy of the database (SQLite's own backup, safe while the app runs)
 * and any new photos, to every target. Records when and how big, or the error.
 */
export async function runBackup(opts: { sqlite?: import("better-sqlite3").Database; db?: Db; date?: string } = {}): Promise<{ ok: boolean; error?: string }> {
  const conn = opts.sqlite && opts.db ? { sqlite: opts.sqlite, db: opts.db } : getDb();
  const date = opts.date ?? today();
  const errors: string[] = [];
  let bytes = 0;
  for (const dir of backupTargets()) {
    try {
      await fs.mkdir(dir, { recursive: true });
      const file = path.join(dir, `cocktails-${date}.db`);
      const tmp = `${file}.partial`;
      await conn.sqlite.backup(tmp);
      await fs.rename(tmp, file);
      bytes = (await fs.stat(file)).size;
      await copyNewPhotos(path.join(dir, "photos"));
      await prune(dir);
    } catch (e) {
      errors.push(`${dir}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (errors.length) {
    setSetting(conn.db, "backup_error", errors.join("; ").slice(0, 500));
    console.error(`[backup] failed: ${errors.length} of ${backupTargets().length} places`);
    return { ok: false, error: errors.join("; ") };
  }
  setSetting(conn.db, "backup_at", new Date().toISOString());
  setSetting(conn.db, "backup_bytes", String(bytes));
  setSetting(conn.db, "backup_error", "");
  console.log(`[backup] ok: ${backupTargets().length} places, ${bytes} bytes`);
  return { ok: true };
}

/** True when there's no backup from today yet and it's past 3 am (household time). */
export function backupDue(status: BackupStatus, now = new Date()): boolean {
  const hour = Number(now.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: process.env.TZ || "America/New_York" }));
  if (!status.lastAt) return true;
  const lastDay = new Date(status.lastAt).toLocaleDateString("en-CA", { timeZone: process.env.TZ || "America/New_York" });
  const todayDay = now.toLocaleDateString("en-CA", { timeZone: process.env.TZ || "America/New_York" });
  return lastDay !== todayDay && hour >= 3;
}

let started = false;

/** Checks every 20 minutes and backs up once a night (and right away if there's never been one). */
export function startBackupSchedule() {
  if (started || process.env.BACKUPS === "off") return;
  started = true;
  const tick = () => {
    try {
      if (backupDue(backupStatus())) void runBackup();
    } catch (e) {
      console.error("[backup] check failed", e instanceof Error ? e.message : e);
    }
  };
  setTimeout(tick, 15_000);
  setInterval(tick, 20 * 60_000).unref();
}

/** True when backups need a look: the last one failed, or none for more than 2½ days. */
export function backupNeedsAttention(s: BackupStatus, now = Date.now()): boolean {
  return Boolean(s.error) || (s.lastAt != null && now - new Date(s.lastAt).getTime() > 2.5 * 86_400_000);
}
