import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";
import { seedIfEmpty } from "./seed";

/** Where the database and photos live. In Docker this is the /data volume. */
export function dataDir(): string {
  return process.env.DATA_DIR ?? path.join(process.cwd(), "data");
}

export type Db = BetterSQLite3Database<typeof schema>;

/** Opens (creating if needed) a database file and brings its tables up to date. */
export function openDb(file: string): { db: Db; sqlite: Database.Database } {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  seedIfEmpty(db);
  return { db, sqlite };
}

const globalForDb = globalThis as unknown as { __cocktailDb?: ReturnType<typeof openDb> };

/** The app's one shared connection. */
export function getDb(): ReturnType<typeof openDb> {
  globalForDb.__cocktailDb ??= openDb(path.join(dataDir(), "cocktails.db"));
  return globalForDb.__cocktailDb;
}
