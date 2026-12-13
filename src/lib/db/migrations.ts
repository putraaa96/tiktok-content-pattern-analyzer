import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { databasePragmasSql, schemaSql } from "./schema.ts";

export const CURRENT_SCHEMA_VERSION = 6;

export interface MigrationResult {
  fromVersion: number;
  toVersion: number;
  appliedVersions: number[];
  backupPath: string | null;
}

interface MigrationOptions {
  databasePath?: string;
  createBackup?: boolean;
}

interface Migration {
  version: number;
  up(database: DatabaseSync): void;
}

function quoteIdentifier(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

function tableExists(database: DatabaseSync, table: string): boolean {
  return Boolean(database.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table));
}

function columnExists(database: DatabaseSync, table: string, column: string): boolean {
  if (!tableExists(database, table)) return false;
  const rows = database.prepare(`PRAGMA table_info(${quoteIdentifier(table)})`).all() as Array<{ name: string }>;
  return rows.some((row) => row.name === column);
}

function addColumn(database: DatabaseSync, table: string, definition: string): void {
  if (!tableExists(database, table)) return;
  const column = definition.trim().split(/\s+/, 1)[0];
  if (!columnExists(database, table, column)) {
    database.exec(`ALTER TABLE ${quoteIdentifier(table)} ADD COLUMN ${definition}`);
  }
}

function applyFoundationSchema(database: DatabaseSync): void {
  const additions: Record<string, string[]> = {
    framework_versions: [
      "contract_json TEXT",
      "contract_sha256 TEXT",
      "extraction_report_json TEXT",
      "source_mime_type TEXT",
      "source_sha256 TEXT",
      "updated_at TEXT",
      "approved_at TEXT",
    ],
    analyses: [
      "framework_contract_sha256 TEXT",
      "analysis_context_json TEXT",
      "thinking_tokens INTEGER NOT NULL DEFAULT 0",
    ],
    replication_projects: [
      "workflow_mode TEXT NOT NULL DEFAULT 'manual' CHECK(workflow_mode IN ('manual','ai'))",
      "product_name TEXT",
      "product_image_path TEXT",
      "product_image_sha256 TEXT",
      "product_image_mime_type TEXT",
      "usp TEXT",
      "verified_facts_json TEXT",
      "target_audience TEXT",
      "additional_context TEXT",
      "target_duration_seconds INTEGER",
      "requested_variants INTEGER",
      "selected_angles_json TEXT",
      "plan_status TEXT",
      "planner_model TEXT",
      "planner_prompt_version TEXT",
      "planner_schema_version TEXT",
      "plan_json TEXT",
    ],
    ai_events: [
      "entity_type TEXT",
      "entity_id TEXT",
      "thinking_tokens INTEGER NOT NULL DEFAULT 0",
    ],
  };

  for (const [table, definitions] of Object.entries(additions)) {
    for (const definition of definitions) addColumn(database, table, definition);
  }

  database.exec(schemaSql);
  database.exec("UPDATE framework_versions SET updated_at=created_at WHERE updated_at IS NULL");
  database.exec("UPDATE framework_versions SET approved_at=created_at WHERE approved_at IS NULL AND status='ready'");
}

function addPerformanceMetrics(database: DatabaseSync): void {
  addColumn(database, "metric_snapshots", "orders INTEGER");
  addColumn(database, "metric_snapshots", "gmv REAL");
  database.exec(schemaSql);
}

function addAnalysisJobContext(database: DatabaseSync): void {
  addColumn(database, "analysis_jobs", "analysis_context_json TEXT");
  database.exec(schemaSql);
}

function addReplicationSegmentReferences(database: DatabaseSync): void {
  addColumn(database,"replication_generation_segments","construct_refs_json TEXT NOT NULL DEFAULT '[]'");
  addColumn(database,"replication_generation_segments","source_pattern_refs_json TEXT NOT NULL DEFAULT '[]'");
  database.exec(schemaSql);
}

function addAssetLibrary(database: DatabaseSync): void {
  database.exec(schemaSql);
}

function addVariantAssetRefs(database: DatabaseSync): void {
  addColumn(database, "replication_variants", "talent_asset_id TEXT");
  addColumn(database, "replication_variants", "product_asset_id TEXT");
  database.exec(schemaSql);
}

const migrations: Migration[] = [
  { version: 1, up: applyFoundationSchema },
  { version: 2, up: addPerformanceMetrics },
  { version: 3, up: addAnalysisJobContext },
  { version: 4, up: addReplicationSegmentReferences },
  { version: 5, up: addAssetLibrary },
  { version: 6, up: addVariantAssetRefs },
];

export function configureDatabase(database: DatabaseSync): void {
  database.exec(databasePragmasSql);
}

export function getSchemaVersion(database: DatabaseSync): number {
  const row = database.prepare("PRAGMA user_version").get() as { user_version?: number } | undefined;
  return Number(row?.user_version || 0);
}

function hasApplicationTables(database: DatabaseSync): boolean {
  return Boolean(database.prepare(
    "SELECT 1 FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' LIMIT 1",
  ).get());
}

function createMigrationBackup(database: DatabaseSync, databasePath: string | undefined): string | null {
  if (!databasePath || databasePath === ":memory:" || !fs.existsSync(databasePath) || !hasApplicationTables(database)) return null;
  const backupDirectory = path.join(path.dirname(databasePath), "backup-before-migrations");
  fs.mkdirSync(backupDirectory, { recursive: true });
  const timestamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
  const parsed = path.parse(databasePath);
  const backupPath = path.join(backupDirectory, `${parsed.name}.schema-v${getSchemaVersion(database)}.${timestamp}${parsed.ext || ".db"}`);
  database.prepare("VACUUM INTO ?").run(backupPath);
  return backupPath;
}

function assertForeignKeys(database: DatabaseSync, version: number): void {
  const violations = database.prepare("PRAGMA foreign_key_check").all();
  if (violations.length > 0) throw new Error(`Migrasi database v${version} menghasilkan ${violations.length} pelanggaran foreign key`);
}

export function migrateDatabase(database: DatabaseSync, options: MigrationOptions = {}): MigrationResult {
  configureDatabase(database);
  const fromVersion = getSchemaVersion(database);
  if (fromVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(`Versi database ${fromVersion} lebih baru daripada aplikasi ${CURRENT_SCHEMA_VERSION}`);
  }

  const pending = migrations.filter((migration) => migration.version > fromVersion);
  const backupPath = pending.length > 0 && options.createBackup !== false
    ? createMigrationBackup(database, options.databasePath)
    : null;
  const appliedVersions: number[] = [];

  for (const migration of pending) {
    database.exec("BEGIN IMMEDIATE");
    try {
      migration.up(database);
      assertForeignKeys(database, migration.version);
      database.exec(`PRAGMA user_version = ${migration.version}`);
      database.exec("COMMIT");
      appliedVersions.push(migration.version);
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }

  // A database that already has the current user_version may still be opened by
  // a newer build whose declarative CREATE statements only add safe indexes.
  if (pending.length === 0) database.exec(schemaSql);
  assertForeignKeys(database, getSchemaVersion(database));

  return {
    fromVersion,
    toVersion: getSchemaVersion(database),
    appliedVersions,
    backupPath,
  };
}
