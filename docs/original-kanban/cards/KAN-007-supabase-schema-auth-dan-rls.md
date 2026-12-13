# KAN-007 - Supabase Schema Auth dan RLS

## Status

Backlog

## Tujuan

Menyiapkan schema minimum, migration, autentikasi owner, dan Row Level Security sesuai model data PRD.

## Dependency

- KAN-006

## Acceptance Criteria

- Migration membuat tabel `users`, `videos`, `metric_snapshots`, `analysis_jobs`, `analyses`, `tags`, `video_tags`, dan `pattern_reports`.
- Field minimum pada PRD tersedia.
- RLS aktif untuk tabel yang menyimpan data aplikasi.
- Akses dibatasi untuk owner yang emailnya ditentukan konfigurasi server.
- Perubahan schema dapat dijalankan ulang di environment baru.

## Test

- Test migration up pada database kosong.
- Test policy memastikan non-owner tidak dapat membaca atau menulis data.
- Test constraint dasar untuk relasi video, metric snapshot, analysis, dan tags.

## Definition of Done

- Acceptance criteria terpenuhi.
- Migration dan policy terdokumentasi.
- Test relevan lulus.
- Tidak ada service role key digunakan dari client.
