# Arsitektur Local-First

## Alur utama

1. Browser mengirim video ke route `/api/analyses`.
2. File divalidasi, disimpan sementara, diperiksa FFprobe, dan diberi SHA-256.
3. SQLite mencari video/cache yang sama.
4. Job dibuat dengan idempotency key dan diproses oleh runner lokal.
5. FFmpeg lokal mengekstrak frame hingga akhir video; Whisper lokal menyalin ucapan bertimestamp, lalu frame dan transkrip dikirim ke Vikey.
6. Output JSON dinormalisasi dan diperiksa validator klaim.
7. Hasil, evidence, tags, token, latency, dan estimasi biaya disimpan.
8. Website memantau job lalu membuka halaman hasil.

## Batas komponen

- `src/app`: halaman dan API route.
- `src/components`: interaksi browser.
- `src/lib/db`: schema dan repository SQLite.
- `src/lib/analysis`: prompt, schema, score, claims, dan runner.
- `src/lib/frameworks`: ekstraksi lokal, Framework Contract, prompt normalizer, staging, dan approval.
- `src/lib/ai/vikey.ts`: satu-satunya provider AI eksternal; `src/lib/ai/media.ts`: praproses video dan audio lokal.
- `src/lib/video.ts`: FFmpeg/FFprobe.
- `src/lib/replication.ts`: validasi dan penggabungan hasil Flow.
- `storage`: media lokal sementara dan output replication.

## Keputusan local-first

- Supabase, RLS, login, dan Cloud Run tidak dipakai pada versi localhost.
- SQLite bawaan Node.js 24 menghindari dependency native tambahan.
- Quick dan Deep memakai provider yang sama tetapi model dapat dibedakan melalui environment.
- URL scraping tidak di-hardcode; provider berada di balik adapter.

## Migrasi SQLite

- `src/lib/db/migrations.ts` memakai `PRAGMA user_version`, `BEGIN IMMEDIATE`, dan `PRAGMA foreign_key_check`.
- Database lama dibackup dengan `VACUUM INTO` sebelum migrasi schema pertama. Backup berada di folder `backup-before-migrations` di samping database.
- Dengan path default, backup berada di `data/backup-before-migrations/` dan diabaikan Git. Database baru kosong tidak membuat folder atau file backup.
- Schema database baru dan hasil migrasi wajib mempunyai hasil `PRAGMA table_info` yang sama; fixture migrasi juga memverifikasi record workflow manual tidak hilang.
- Migrasi v2 menambah `metric_snapshots.orders INTEGER NULL` dan `metric_snapshots.gmv REAL NULL`; row lama tetap `NULL` agar tidak membentuk angka nol palsu.

## Status framework

- `draft`: belum tersedia untuk analisis; version dapat masih direview atau menunggu enable.
- `active`: tersedia untuk dipilih. Status ini non-eksklusif sehingga beberapa framework boleh aktif bersamaan.
- `disabled`: disembunyikan dari analisis baru, tetapi analysis lama tetap dapat memuatnya melalui `framework_version_id`.

Endpoint kompatibilitas `/activate` sekarang hanya meng-enable framework target dan tidak pernah menonaktifkan framework lain.

## Import framework

1. Route menerima PDF/TXT/MD atau paste teks.
2. PDF.js membaca text layer secara lokal; magic bytes, ukuran, page count, UTF-8, dan indikasi scan divalidasi sebelum panggilan AI.
3. Source dan extraction report masuk `framework_import_drafts`, belum masuk katalog.
4. Vikey membentuk Framework Contract JSON dengan source diperlakukan sebagai data tidak tepercaya.
5. Zod dan semantic validator memeriksa jumlah/urutan construct, referensi relationship, evidence rules, serta rentang source page.
6. User mereview contract. Approval atomik baru membuat `framework_versions.status = ready` dan parent `frameworks.status = active` tanpa menonaktifkan framework lain.

Dependency PDF.js dipin pada `pdfjs-dist@6.3.289`, di-import dari `pdfjs-dist/legacy/build/pdf.mjs`, dan lifecycle ditutup melalui `loadingTask.destroy()`.

## Identitas analisis

- Tanpa framework selalu direpresentasikan sebagai `framework_version_id = NULL` dan identitas cache/idempotency `no-framework`.
- Runner tidak boleh fallback dari `NULL` ke framework active.
- Cache memisahkan framework version, contract hash, mode, model, prompt version, schema version, dan rubric version.
- Token output yang terlihat dan thinking token dicatat terpisah. Output Vikey sudah mencakup thinking token; estimasi biaya tidak menghitungnya dua kali.
