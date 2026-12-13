# Laporan Tahap 1 — Fondasi Migrasi

Tanggal verifikasi: 20 September 2026

## Hasil

Tahap 1 selesai. Project sekarang mempunyai migration runner SQLite berversi, schema fondasi untuk framework import dan replikasi AI, status framework non-eksklusif, identitas analisis yang membedakan framework version dari `no-framework`, serta pencatatan thinking token Gemini.

Tahap 2 belum dimulai. Spike PDF Windows tetap menjadi gate pertama sebelum `pdfjs-dist` atau fallback `pdf-parse` ditambahkan.

## Perubahan database

- Schema version saat ini: `PRAGMA user_version = 1`.
- Database lama dibackup dengan `VACUUM INTO` ke folder `backup-before-migrations` sebelum migrasi pertama.
- Setiap migrasi memakai `BEGIN IMMEDIATE`, memeriksa `PRAGMA foreign_key_check`, lalu menaikkan `user_version`.
- Tabel baru: `framework_import_drafts`, `replication_variants`, dan `replication_generation_segments`.
- Kolom baru ditambahkan ke `framework_versions`, `analyses`, `replication_projects`, dan `ai_events`.
- Workflow replikasi manual tetap memakai `replication_segments`; data lama tidak dipindah atau dihapus.
- Test membandingkan `PRAGMA table_info` semua tabel database baru dengan database hasil migrasi dan memastikan record video, metrik, framework, analysis, collection, serta replikasi manual tetap ada.

## Semantik framework

- `draft`: belum tersedia untuk analisis; version dapat masih direview atau menunggu enable.
- `active`: tersedia untuk dipilih dan tidak eksklusif. Beberapa framework boleh active bersamaan.
- `disabled`: disembunyikan untuk analisis baru; analysis lama tetap dapat memuat version yang direferensikan.
- Route kompatibilitas `/activate` sekarang hanya meng-enable target. Tidak ada lagi query yang menonaktifkan framework active lain.

## No-framework dan cache

- `framework_version_id = NULL` berarti pilihan eksplisit tanpa framework.
- Runner mengembalikan `null` untuk pilihan tersebut dan tidak memanggil `getActiveVersion()`.
- Framework version yang dipilih tetapi hilang menghasilkan error jelas; tidak diganti diam-diam.
- Idempotency key memuat version id atau literal `no-framework`.
- Cache key memisahkan video hash, framework identity, contract hash, mode, provider, model, prompt version, schema version, dan rubric version.

Catatan: form/API pemilihan framework opsional baru dikerjakan pada Tahap 3. Sampai saat itu, route Quick/Deep lama masih memilih framework active, tetapi runner dan identitas cache sudah aman menerima job tanpa framework.

## Verifikasi Gemini

Dokumentasi resmi Google yang diperiksa pada 20 September 2026 menyatakan:

- Model code stabil: `gemini-3.5-flash-lite`.
- Input yang didukung mencakup text, image, video, audio, dan PDF; thinking dan structured output didukung.
- Tarif Standard paid tier: USD 0,30 per satu juta input token dan USD 2,50 per satu juta output token.
- Harga output mencakup thinking token.
- API mengembalikan `thoughtsTokenCount` terpisah dari `candidatesTokenCount` untuk model thinking.

Referensi:

- [Gemini 3.5 Flash-Lite model](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite)
- [Gemini Developer API pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [GenerateContent UsageMetadata](https://ai.google.dev/api/generate-content#v1beta.UsageMetadata)

`.env.example` sudah memakai model dan tarif tersebut. Runtime menyimpan response token dan thinking token secara terpisah, lalu memasukkan keduanya ke estimasi biaya output.

## Gate verifikasi

| Perintah | Hasil |
|---|---|
| `npm run lint` | Lulus, exit 0 |
| `npm run typecheck` | Lulus, exit 0 |
| `npm test` | Lulus, 15/15 test, exit 0 |
| `npm run build` | Lulus, Next.js 16.3.5, exit 0 |

Test baru mencakup:

- paritas schema database baru vs hasil migrasi;
- preservation data lama dan backup migrasi;
- foreign key check;
- status active non-eksklusif dan enable idempoten;
- runner tanpa framework tidak fallback;
- idempotency/cache identity `no-framework` vs version id;
- estimasi biaya yang memasukkan thinking token.

## File utama

- `src/lib/db/migrations.ts`
- `src/lib/db/schema.ts`
- `src/lib/db/index.ts`
- `src/lib/db/repositories.ts`
- `src/lib/frameworks/status.ts`
- `src/lib/analysis/identity.ts`
- `src/lib/analysis/runner.ts`
- `src/lib/ai/usage.ts`
- `src/lib/gemini.ts`
- `tests/database-migrations.test.ts`
- `tests/analysis-identity.test.ts`
- `tests/usage.test.ts`

## Gate berikutnya

Tahap 2 wajib dimulai dengan route Next.js yang membaca satu PDF berbasis teks di Windows memakai `pdfjs-dist`. Versi Node, Windows, Next.js, konfigurasi worker, hasil jumlah halaman/teks, dan error harus dilaporkan sebelum implementasi framework import dilanjutkan. Jika spike gagal, percobaan kedua memakai `pdf-parse` dan hasilnya dilaporkan sebelum keputusan dependency.
