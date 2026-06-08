import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { appConfig } from "../config.js";
import * as schema from "./schema.js";

function resolveSqlitePath(databaseUrl: string): string {
  if (databaseUrl.startsWith("file:")) {
    return databaseUrl.slice("file:".length);
  }

  return databaseUrl;
}

const sqlite = new Database(resolveSqlitePath(appConfig.databaseUrl));
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export const sqliteClient = sqlite;
