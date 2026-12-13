export const databasePragmasSql = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
`;

export const schemaSql = `

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS videos (
  id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL CHECK(source_type IN ('upload','tiktok_url')),
  source_url TEXT,
  canonical_url TEXT,
  platform_video_id TEXT,
  original_name TEXT,
  local_path TEXT,
  file_hash TEXT,
  mime_type TEXT,
  size_bytes INTEGER DEFAULT 0,
  duration_seconds REAL,
  width INTEGER,
  height INTEGER,
  format TEXT,
  creator_name TEXT,
  caption TEXT,
  thumbnail_url TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  media_expires_at TEXT,
  UNIQUE(file_hash),
  UNIQUE(canonical_url)
);

CREATE TABLE IF NOT EXISTS metric_snapshots (
  id TEXT PRIMARY KEY,
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  views INTEGER,
  likes INTEGER,
  comments INTEGER,
  shares INTEGER,
  followers INTEGER,
  posted_at TEXT,
  captured_at TEXT NOT NULL,
  orders INTEGER,
  gmv REAL
);

CREATE TABLE IF NOT EXISTS frameworks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  status TEXT NOT NULL CHECK(status IN ('draft','active','disabled')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS framework_versions (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES frameworks(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  source_name TEXT,
  source_path TEXT,
  content TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('uploaded','extracted','ready','failed')),
  created_at TEXT NOT NULL,
  contract_json TEXT,
  contract_sha256 TEXT,
  extraction_report_json TEXT,
  source_mime_type TEXT,
  source_sha256 TEXT,
  updated_at TEXT,
  approved_at TEXT,
  UNIQUE(framework_id, version)
);

CREATE TABLE IF NOT EXISTS framework_import_drafts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  input_mode TEXT NOT NULL CHECK(input_mode IN ('upload','paste')),
  source_name TEXT,
  source_path TEXT,
  source_mime_type TEXT,
  source_size_bytes INTEGER,
  source_sha256 TEXT,
  extracted_text TEXT,
  extraction_report_json TEXT,
  contract_json TEXT,
  contract_sha256 TEXT,
  status TEXT NOT NULL CHECK(status IN ('uploaded','extracted','normalizing','review','failed','approved','cancelled')),
  error_code TEXT,
  error_message_safe TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  approved_framework_version_id TEXT REFERENCES framework_versions(id)
);

CREATE TABLE IF NOT EXISTS analysis_jobs (
  id TEXT PRIMARY KEY,
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  framework_version_id TEXT REFERENCES framework_versions(id),
  mode TEXT NOT NULL CHECK(mode IN ('quick','deep')),
  status TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  progress INTEGER NOT NULL DEFAULT 0,
  stage_message TEXT,
  error_code TEXT,
  error_message_safe TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  started_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  analysis_context_json TEXT
);

CREATE TABLE IF NOT EXISTS analyses (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL UNIQUE REFERENCES analysis_jobs(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  schema_version TEXT NOT NULL,
  rubric_version TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  result_json TEXT NOT NULL,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,
  estimated_cost_usd REAL DEFAULT 0,
  cache_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  framework_contract_sha256 TEXT,
  analysis_context_json TEXT,
  thinking_tokens INTEGER NOT NULL DEFAULT 0,
  UNIQUE(cache_key)
);

CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL CHECK(source IN ('ai','manual')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS video_tags (
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY(video_id, tag_id)
);

CREATE TABLE IF NOT EXISTS ai_events (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES analysis_jobs(id) ON DELETE SET NULL,
  event_name TEXT NOT NULL,
  provider TEXT,
  model TEXT,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,
  estimated_cost_usd REAL DEFAULT 0,
  error_code TEXT,
  created_at TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  thinking_tokens INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pattern_reports (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  filters_json TEXT NOT NULL,
  result_json TEXT NOT NULL,
  sample_size INTEGER NOT NULL,
  confidence TEXT NOT NULL,
  input_version_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS collection_videos (
  collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  PRIMARY KEY(collection_id, video_id)
);

CREATE TABLE IF NOT EXISTS replication_projects (
  id TEXT PRIMARY KEY,
  video_id TEXT REFERENCES videos(id) ON DELETE SET NULL,
  analysis_id TEXT REFERENCES analyses(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  expected_width INTEGER NOT NULL DEFAULT 1080,
  expected_height INTEGER NOT NULL DEFAULT 1920,
  status TEXT NOT NULL CHECK(status IN ('draft','uploading','ready','rendering','completed','failed')),
  output_path TEXT,
  error_message_safe TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  workflow_mode TEXT NOT NULL DEFAULT 'manual' CHECK(workflow_mode IN ('manual','ai')),
  product_name TEXT,
  product_image_path TEXT,
  product_image_sha256 TEXT,
  product_image_mime_type TEXT,
  usp TEXT,
  verified_facts_json TEXT,
  target_audience TEXT,
  additional_context TEXT,
  target_duration_seconds INTEGER,
  requested_variants INTEGER,
  selected_angles_json TEXT,
  plan_status TEXT,
  planner_model TEXT,
  planner_prompt_version TEXT,
  planner_schema_version TEXT,
  plan_json TEXT
);

CREATE TABLE IF NOT EXISTS replication_segments (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES replication_projects(id) ON DELETE CASCADE,
  segment_order INTEGER NOT NULL,
  expected_duration REAL NOT NULL,
  instruction TEXT,
  uploaded_path TEXT,
  actual_duration REAL,
  width INTEGER,
  height INTEGER,
  format TEXT,
  validation_status TEXT NOT NULL DEFAULT 'pending',
  validation_message TEXT,
  UNIQUE(project_id, segment_order)
);

CREATE TABLE IF NOT EXISTS replication_variants (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES replication_projects(id) ON DELETE CASCADE,
  variant_order INTEGER NOT NULL,
  assigned_angle TEXT NOT NULL,
  concept_title TEXT NOT NULL,
  differentiation_key TEXT NOT NULL,
  variation_signature_json TEXT NOT NULL,
  continuity_bible_json TEXT NOT NULL,
  plan_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  output_path TEXT,
  error_message_safe TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  talent_asset_id TEXT,
  product_asset_id TEXT,
  UNIQUE(project_id, variant_order)
);

CREATE TABLE IF NOT EXISTS replication_generation_segments (
  id TEXT PRIMARY KEY,
  variant_id TEXT NOT NULL REFERENCES replication_variants(id) ON DELETE CASCADE,
  segment_order INTEGER NOT NULL,
  start_second REAL NOT NULL,
  end_second REAL NOT NULL,
  expected_duration REAL NOT NULL CHECK(expected_duration > 0 AND expected_duration <= 10),
  purpose TEXT NOT NULL,
  visual_direction TEXT NOT NULL,
  shot_sequence_json TEXT NOT NULL,
  voice_over TEXT NOT NULL,
  text_overlay TEXT NOT NULL,
  audio_direction TEXT NOT NULL,
  transition_to_next TEXT NOT NULL,
  end_state TEXT NOT NULL,
  generation_prompt TEXT NOT NULL,
  negative_prompt TEXT NOT NULL,
  uploaded_path TEXT,
  actual_duration REAL,
  width INTEGER,
  height INTEGER,
  format TEXT,
  validation_status TEXT NOT NULL DEFAULT 'pending',
  validation_message TEXT,
  construct_refs_json TEXT NOT NULL DEFAULT '[]',
  source_pattern_refs_json TEXT NOT NULL DEFAULT '[]',
  UNIQUE(variant_id, segment_order)
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('talent','product')),
  name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  archived_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON analysis_jobs(status, created_at);
CREATE INDEX IF NOT EXISTS idx_jobs_video ON analysis_jobs(video_id, mode);
CREATE INDEX IF NOT EXISTS idx_analyses_video ON analyses(video_id, created_at);
CREATE INDEX IF NOT EXISTS idx_metrics_video ON metric_snapshots(video_id, captured_at);
CREATE INDEX IF NOT EXISTS idx_ai_events_created ON ai_events(created_at);
CREATE INDEX IF NOT EXISTS idx_framework_import_drafts_status ON framework_import_drafts(status, created_at);
CREATE INDEX IF NOT EXISTS idx_replication_variants_project ON replication_variants(project_id, variant_order);
CREATE INDEX IF NOT EXISTS idx_replication_generation_segments_variant ON replication_generation_segments(variant_id, segment_order);
CREATE INDEX IF NOT EXISTS idx_assets_kind ON assets(kind, archived_at, created_at);
CREATE INDEX IF NOT EXISTS idx_replication_projects_analysis_mode ON replication_projects(analysis_id, workflow_mode);
`;

export const defaultFramework = {
  name: "Framework 5E",
  description: "Analisis kreatif Essentials, Eksplorasi, Ekstraksi, Eksploitasi, dan Evaluasi.",
  content: `
Framework 5E v1

1. Essentials: identifikasi pesan utama, target audiens, masalah, janji manfaat, dan bukti yang benar-benar terlihat atau terdengar.
2. Eksplorasi: identifikasi hook, angle, format, pola visual, voice-over, overlay, pacing, transisi, retention device, dan CTA.
3. Ekstraksi: pisahkan komponen yang dapat digunakan ulang tanpa menyalin identitas kreator secara menyesatkan.
4. Eksploitasi: buat 3–5 konsep adaptasi dengan hook, shot, VO, overlay, pacing, transisi, retention, dan CTA yang berbeda.
5. Evaluasi: nilai kualitas kreatif, confidence, bukti bertimestamp, keterbatasan data, dan potensi klaim berisiko.

Framework tidak boleh menganggap views sebagai bukti kualitas kreatif, tidak boleh mengarang harga/promo, dan tidak boleh menyatakan GMV, conversion, retention, click, saves, atau revenue tanpa data aktual.
`.trim()
};
