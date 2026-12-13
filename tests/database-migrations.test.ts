import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  CURRENT_SCHEMA_VERSION,
  getSchemaVersion,
  migrateDatabase,
} from "../src/lib/db/migrations.ts";
import { schemaSql } from "../src/lib/db/schema.ts";
import { enableFramework, FRAMEWORK_STATUS_MEANINGS } from "../src/lib/frameworks/status.ts";

const addedColumns: Record<string, string[]> = {
  framework_versions: [
    "contract_json", "contract_sha256", "extraction_report_json", "source_mime_type",
    "source_sha256", "updated_at", "approved_at",
  ],
  analyses: ["framework_contract_sha256", "analysis_context_json", "thinking_tokens"],
  ai_events: ["entity_type", "entity_id", "thinking_tokens"],
  replication_projects: [
    "workflow_mode", "product_name", "product_image_path", "product_image_sha256",
    "product_image_mime_type", "usp", "verified_facts_json", "target_audience",
    "additional_context", "target_duration_seconds", "requested_variants",
    "selected_angles_json", "plan_status", "planner_model", "planner_prompt_version",
    "planner_schema_version", "plan_json",
  ],
};

const versionTwoColumns = ["orders", "gmv"];
const versionThreeColumns = ["analysis_context_json"];
const versionFourColumns = ["construct_refs_json", "source_pattern_refs_json"];

function quoteIdentifier(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

function downgradeToVersionTwo(database: DatabaseSync): void {
  for (const column of [...versionFourColumns].reverse()) {
    database.exec(`ALTER TABLE replication_generation_segments DROP COLUMN ${quoteIdentifier(column)}`);
  }
  for (const column of [...versionThreeColumns].reverse()) {
    database.exec(`ALTER TABLE analysis_jobs DROP COLUMN ${quoteIdentifier(column)}`);
  }
  database.exec("PRAGMA user_version = 2");
}

function downgradeToVersionOne(database: DatabaseSync): void {
  downgradeToVersionTwo(database);
  for (const column of [...versionTwoColumns].reverse()) {
    database.exec(`ALTER TABLE metric_snapshots DROP COLUMN ${quoteIdentifier(column)}`);
  }
  database.exec("PRAGMA user_version = 1");
}

function downgradeToLegacySchema(database: DatabaseSync): void {
  downgradeToVersionOne(database);
  database.exec(`
    DROP INDEX idx_framework_import_drafts_status;
    DROP INDEX idx_replication_generation_segments_variant;
    DROP INDEX idx_replication_variants_project;
    DROP INDEX idx_replication_projects_analysis_mode;
    DROP TABLE replication_generation_segments;
    DROP TABLE replication_variants;
    DROP TABLE framework_import_drafts;
  `);
  for (const [table, columns] of Object.entries(addedColumns)) {
    for (const column of [...columns].reverse()) {
      database.exec(`ALTER TABLE ${quoteIdentifier(table)} DROP COLUMN ${quoteIdentifier(column)}`);
    }
  }
  database.exec("PRAGMA user_version = 0");
}

function insertLegacyRows(database: DatabaseSync): void {
  const now = "2026-01-02T03:04:05.000Z";
  database.prepare(`INSERT INTO videos
    (id,source_type,original_name,local_path,file_hash,mime_type,size_bytes,duration_seconds,width,height,format,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run("vid_old", "upload", "lama.mp4", "storage/lama.mp4", "hash-old", "video/mp4", 123, 10, 1080, 1920, "mp4", now, now);
  database.prepare("INSERT INTO metric_snapshots (id,video_id,views,likes,captured_at) VALUES (?,?,?,?,?)")
    .run("met_old", "vid_old", 1000, 100, now);
  database.prepare("INSERT INTO frameworks (id,name,description,status,created_at,updated_at) VALUES (?,?,?,?,?,?)")
    .run("fw_old", "Framework Lama", "fixture", "active", now, now);
  database.prepare(`INSERT INTO framework_versions
    (id,framework_id,version,source_name,content,status,created_at) VALUES (?,?,?,?,?,?,?)`)
    .run("fwv_old", "fw_old", 1, "legacy.txt", "isi", "ready", now);
  database.prepare(`INSERT INTO analysis_jobs
    (id,video_id,framework_version_id,mode,status,idempotency_key,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?)`)
    .run("job_old", "vid_old", "fwv_old", "quick", "COMPLETED", "legacy-key", now, now);
  database.prepare(`INSERT INTO analyses
    (id,job_id,video_id,mode,prompt_version,schema_version,rubric_version,provider,model,result_json,cache_key,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run("ana_old", "job_old", "vid_old", "quick", "1", "1", "1", "gemini", "legacy-model", "{}", "legacy-cache", now);
  database.prepare("INSERT INTO collections (id,name,description,created_at,updated_at) VALUES (?,?,?,?,?)")
    .run("col_old", "Koleksi Lama", "fixture", now, now);
  database.prepare("INSERT INTO collection_videos (collection_id,video_id) VALUES (?,?)")
    .run("col_old", "vid_old");
  database.prepare(`INSERT INTO replication_projects
    (id,video_id,analysis_id,name,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`)
    .run("rep_old", "vid_old", "ana_old", "Manual Lama", "draft", now, now);
  database.prepare(`INSERT INTO replication_segments
    (id,project_id,segment_order,expected_duration,instruction) VALUES (?,?,?,?,?)`)
    .run("seg_old", "rep_old", 1, 10, "Instruksi lama");
}

function applicationTables(database: DatabaseSync): string[] {
  return (database.prepare(`SELECT name FROM sqlite_master
    WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).all() as Array<{ name: string }>)
    .map((row) => row.name);
}

function tableInfo(database: DatabaseSync, table: string): unknown[] {
  return database.prepare(`PRAGMA table_info(${quoteIdentifier(table)})`).all();
}

test("database baru dan hasil migrasi memiliki PRAGMA table_info yang sama", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "tiktok-migration-test-"));
  const freshPath = path.join(directory, "fresh.db");
  const legacyPath = path.join(directory, "legacy.db");
  const versionOnePath = path.join(directory, "version-one.db");
  const versionTwoPath = path.join(directory, "version-two.db");
  const fresh = new DatabaseSync(freshPath);
  const legacy = new DatabaseSync(legacyPath);
  const versionOne = new DatabaseSync(versionOnePath);
  const versionTwo = new DatabaseSync(versionTwoPath);
  t.after(() => { fresh.close(); legacy.close(); versionOne.close(); versionTwo.close(); });
  t.after(() => fs.rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));

  const freshResult = migrateDatabase(fresh, { databasePath: freshPath });
  assert.equal(freshResult.backupPath, null);
  assert.equal(fs.existsSync(path.join(directory, "backup-before-migrations")), false,
    "database baru kosong tidak boleh membuat folder backup");

  legacy.exec(schemaSql);
  downgradeToLegacySchema(legacy);
  insertLegacyRows(legacy);
  const migratedResult = migrateDatabase(legacy, { databasePath: legacyPath });

  versionOne.exec(schemaSql);
  downgradeToVersionOne(versionOne);
  insertLegacyRows(versionOne);
  const versionOneResult = migrateDatabase(versionOne, { databasePath: versionOnePath });

  versionTwo.exec(schemaSql);
  downgradeToVersionTwo(versionTwo);
  insertLegacyRows(versionTwo);
  const versionTwoResult = migrateDatabase(versionTwo, { databasePath: versionTwoPath });

  assert.equal(freshResult.toVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(migratedResult.fromVersion, 0);
  assert.equal(migratedResult.toVersion, CURRENT_SCHEMA_VERSION);
  assert.ok(migratedResult.backupPath);
  assert.equal(fs.existsSync(migratedResult.backupPath!), true);
  assert.equal(path.basename(path.dirname(migratedResult.backupPath!)), "backup-before-migrations");
  assert.equal(versionOneResult.fromVersion, 1);
  assert.deepEqual(versionOneResult.appliedVersions, [2, 3, 4, 5, 6]);
  assert.ok(versionOneResult.backupPath);
  assert.equal(versionTwoResult.fromVersion, 2);
  assert.deepEqual(versionTwoResult.appliedVersions, [3, 4, 5, 6]);
  assert.ok(versionTwoResult.backupPath);

  const freshTables = applicationTables(fresh);
  assert.deepEqual(applicationTables(legacy), freshTables);
  assert.deepEqual(applicationTables(versionOne), freshTables);
  assert.deepEqual(applicationTables(versionTwo), freshTables);
  for (const table of freshTables) {
    assert.deepEqual(tableInfo(legacy, table), tableInfo(fresh, table), `schema berbeda pada tabel ${table}`);
    assert.deepEqual(tableInfo(versionOne, table), tableInfo(fresh, table), `schema v1 berbeda pada tabel ${table}`);
    assert.deepEqual(tableInfo(versionTwo, table), tableInfo(fresh, table), `schema v2 berbeda pada tabel ${table}`);
  }
  assert.deepEqual(legacy.prepare("PRAGMA foreign_key_check").all(), []);
  assert.equal(getSchemaVersion(legacy), CURRENT_SCHEMA_VERSION);

  for (const [table, expected] of [
    ["videos", 1], ["metric_snapshots", 1], ["frameworks", 1], ["framework_versions", 1],
    ["analysis_jobs", 1], ["analyses", 1], ["collections", 1], ["collection_videos", 1],
    ["replication_projects", 1], ["replication_segments", 1],
  ] as const) {
    const row = legacy.prepare(`SELECT COUNT(*) count FROM ${quoteIdentifier(table)}`).get() as { count: number };
    assert.equal(Number(row.count), expected, `data lama hilang dari ${table}`);
  }
  const version = legacy.prepare("SELECT updated_at,approved_at FROM framework_versions WHERE id='fwv_old'").get() as Record<string, unknown>;
  assert.equal(version.updated_at, "2026-01-02T03:04:05.000Z");
  assert.equal(version.approved_at, "2026-01-02T03:04:05.000Z");
  const project = legacy.prepare("SELECT workflow_mode FROM replication_projects WHERE id='rep_old'").get() as { workflow_mode: string };
  assert.equal(project.workflow_mode, "manual");
  const legacyMetrics = legacy.prepare("SELECT orders,gmv FROM metric_snapshots WHERE id='met_old'").get() as { orders: number | null; gmv: number | null };
  assert.equal(legacyMetrics.orders, null);
  assert.equal(legacyMetrics.gmv, null);
});

test("framework active bersifat non-eksklusif dan enable idempoten", () => {
  const database = new DatabaseSync(":memory:");
  migrateDatabase(database, { createBackup: false });
  const now = "2026-01-01T00:00:00.000Z";
  database.prepare("INSERT INTO frameworks (id,name,status,created_at,updated_at) VALUES (?,?,?,?,?)")
    .run("fw_a", "A", "active", now, now);
  database.prepare("INSERT INTO frameworks (id,name,status,created_at,updated_at) VALUES (?,?,?,?,?)")
    .run("fw_b", "B", "active", now, now);
  database.prepare("INSERT INTO frameworks (id,name,status,created_at,updated_at) VALUES (?,?,?,?,?)")
    .run("fw_c", "C", "draft", now, now);

  assert.equal(enableFramework(database, "fw_c", "2026-01-02T00:00:00.000Z"), true);
  assert.equal(enableFramework(database, "fw_c", "2026-01-03T00:00:00.000Z"), true);
  const active = database.prepare("SELECT id FROM frameworks WHERE status='active' ORDER BY id").all() as Array<{ id: string }>;
  assert.deepEqual(active.map((row) => row.id), ["fw_a", "fw_b", "fw_c"]);
  assert.match(FRAMEWORK_STATUS_MEANINGS.active, /lebih dari satu/i);
  database.close();
});
