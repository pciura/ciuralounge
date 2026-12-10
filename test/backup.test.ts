import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDb } from "@/server/db";
import { backupDue, backupStatus, KEEP_NIGHTS, runBackup } from "@/server/backup";

let dir: string;
const env = { ...process.env };
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "cl-backup-"));
  process.env.DATA_DIR = path.join(dir, "data");
  process.env.BACKUP_DIR = path.join(dir, "nas");
  fs.mkdirSync(path.join(dir, "data", "photos"), { recursive: true });
  fs.writeFileSync(path.join(dir, "data", "photos", "d1-abcdef12-sq.webp"), "x");
});
afterEach(() => {
  process.env = { ...env };
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("backups", () => {
  it("copies the database and photos to both places, and the copy restores", async () => {
    const conn = openDb(path.join(dir, "data", "cocktails.db"));
    expect((await runBackup({ ...conn, date: "2026-12-09" })).ok).toBe(true);
    for (const place of [path.join(dir, "data", "backups"), path.join(dir, "nas")]) {
      const copy = new Database(path.join(place, "cocktails-2026-12-09.db"), { readonly: true });
      expect(copy.prepare("select count(*) n from recipes").get()).toEqual({ n: 15 });
      expect(copy.pragma("integrity_check", { simple: true })).toBe("ok");
      copy.close();
      expect(fs.existsSync(path.join(place, "photos", "d1-abcdef12-sq.webp"))).toBe(true);
    }
    const s = backupStatus(conn.db);
    expect(s.error).toBeNull();
    expect(s.lastBytes).toBeGreaterThan(0);
  });

  it(`keeps only the last ${KEEP_NIGHTS} nights`, async () => {
    const conn = openDb(path.join(dir, "data", "cocktails.db"));
    for (let i = 1; i <= KEEP_NIGHTS + 3; i++) await runBackup({ ...conn, date: `2026-11-${String(i).padStart(2, "0")}` });
    const files = fs.readdirSync(path.join(dir, "nas")).filter((f) => f.endsWith(".db"));
    expect(files).toHaveLength(KEEP_NIGHTS);
    expect(files.sort()[0]).toBe("cocktails-2026-11-04.db");
  });

  it("records a failure instead of failing silently", async () => {
    fs.writeFileSync(path.join(dir, "blocked"), "a file, not a folder");
    process.env.BACKUP_DIR = path.join(dir, "blocked");
    const conn = openDb(path.join(dir, "data", "cocktails.db"));
    const res = await runBackup({ ...conn, date: "2026-12-09" });
    expect(res.ok).toBe(false);
    expect(backupStatus(conn.db).error).toContain("blocked");
  });

  it("is due once a night after 3 am", () => {
    process.env.TZ = "America/New_York";
    const s = (lastAt: string | null) => ({ lastAt, lastBytes: null, error: null, targets: 1 });
    expect(backupDue(s(null), new Date("2026-12-10T12:00:00Z"))).toBe(true);
    expect(backupDue(s("2026-12-10T08:30:00Z"), new Date("2026-12-10T12:00:00Z"))).toBe(false);
    // 2 am in New York the next night: not yet; 3:30 am: yes
    expect(backupDue(s("2026-12-10T08:30:00Z"), new Date("2026-12-11T07:00:00Z"))).toBe(false);
    expect(backupDue(s("2026-12-10T08:30:00Z"), new Date("2026-12-11T08:30:00Z"))).toBe(true);

  });
});
