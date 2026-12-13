import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env } from "@/lib/env";
import { defaultFramework } from "@/lib/db/schema";
import { migrateDatabase } from "@/lib/db/migrations";
import { id, nowIso } from "@/lib/utils";

declare global {
  var __tiktokAnalyzerDb: DatabaseSync | undefined;
}

function initialize(): DatabaseSync {
  fs.mkdirSync(path.dirname(env.databasePath), { recursive: true });
  const database = new DatabaseSync(env.databasePath);
  migrateDatabase(database, { databasePath: env.databasePath });
  seed(database);
  return database;
}

function seed(database: DatabaseSync): void {
  const exists = database.prepare("SELECT id FROM frameworks WHERE name = ?").get(defaultFramework.name) as { id: string } | undefined;
  if (exists) return;
  const createdAt = nowIso();
  const frameworkId = id("fw_");
  const versionId = id("fwv_");
  database.exec("BEGIN");
  try {
    database.prepare(`INSERT INTO frameworks (id,name,description,status,created_at,updated_at) VALUES (?,?,?,?,?,?)`)
      .run(frameworkId, defaultFramework.name, defaultFramework.description, "active", createdAt, createdAt);
    database.prepare(`INSERT INTO framework_versions
      (id,framework_id,version,source_name,content,status,created_at,updated_at,approved_at)
      VALUES (?,?,?,?,?,?,?,?,?)`)
      .run(versionId, frameworkId, 1, "built-in", defaultFramework.content, "ready", createdAt, createdAt, createdAt);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

export const db = global.__tiktokAnalyzerDb ?? initialize();
if (process.env.NODE_ENV !== "production") global.__tiktokAnalyzerDb = db;

export function transaction<T>(callback: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = callback();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
