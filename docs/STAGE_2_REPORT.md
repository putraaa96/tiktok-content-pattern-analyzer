# Laporan Tahap 2 — Import Framework

## Status

Tahap 2 selesai diimplementasikan setelah spike Windows dinyatakan lulus oleh pengguna.

Lingkungan spike yang diterima: Windows 10.0.26200, Node.js 24.21.0, npm 11.19.0, Next.js 16.3.5 Turbopack x64. PDF teks 2 halaman/2.803 karakter berhasil dibaca dalam 2,4 detik dan build lulus.

## Keputusan yang dikunci

- `pdfjs-dist` dipin persis `6.3.289`; tidak ada fallback `pdf-parse`.
- Import server memakai `pdfjs-dist/legacy/build/pdf.mjs`, `serverExternalPackages: ["pdfjs-dist"]`, dan menutup lifecycle lewat `loadingTask.destroy()`.
- PDF scan/tanpa text layer ditolak. OCR otomatis tidak ditambahkan.
- TXT dan Markdown wajib UTF-8.
- Batas: PDF 20 MB/100 halaman, teks 2 MB, dan maksimal 120.000 karakter untuk prompt Gemini.
- Source framework selalu melalui draft staging. Framework baru masuk katalog setelah contract tervalidasi, direview, dan di-approve.
- Structured output memakai `responseJsonSchema`, kemudian selalu divalidasi ulang oleh Zod dan aturan semantik server. Dokumentasi resmi Gemini menyatakan structured output mengikuti JSON Schema dan aplikasi tetap perlu memvalidasi nilai hasil model: <https://ai.google.dev/gemini-api/docs/structured-output>.

## Migrasi v2 sebelum fitur

- `metric_snapshots.orders INTEGER NULL`.
- `metric_snapshots.gmv REAL NULL`.
- Paritas `PRAGMA table_info` diuji untuk database fresh v2, v1→v2, dan v0→v2.
- Row lama mempertahankan data dan memperoleh `orders = NULL`, `gmv = NULL`.
- Backup database lama dibuat dengan `VACUUM INTO` di folder `backup-before-migrations` yang berdampingan dengan DB. Untuk path default: `data/backup-before-migrations/`.
- Database baru kosong tidak membuat folder/file backup.
- Folder backup default sudah ditambahkan ke `.gitignore`.

## Alur yang tersedia

1. Pilih upload PDF/TXT/MD atau paste teks.
2. Lihat extraction report: ukuran, halaman, halaman kosong, karakter yang dibaca/dikirim, dan warning truncation.
3. Klik **Bedah framework**.
4. Gemini menghasilkan Framework Contract JSON dalam Bahasa Indonesia.
5. Server menormalkan dan memvalidasi construct, urutan, relationship, evidence rules, source page, limitation, dan ambiguity.
6. Review contract di UI; pilih **Bedah ulang**, **Batal**, atau **Simpan framework**.
7. Approval membuat version `ready` dan framework `active` secara non-eksklusif.
8. Draft gagal atau belum selesai dapat dibuka kembali setelah refresh.

Endpoint lama `POST /api/frameworks` tidak lagi dapat menyimpan content mentah langsung; request kompatibilitas diarahkan menjadi draft staging.

## Keamanan dan validasi

- MIME/extension diverifikasi bersama magic bytes PDF.
- Source dibatasi oleh delimiter `<untrusted_framework_source>` dan instruksi di dalam dokumen wajib diabaikan.
- Construct minimal 1, maksimal 30, ID dinormalisasi snake_case dan wajib unik.
- Relationship yang menunjuk construct tidak tersedia ditolak.
- Source page di luar rentang ditolak; source page harus kosong untuk paste teks.
- Empat evidence label selalu tersedia: `observed`, `inferred`, `requires_external_data`, dan `recommendation`.
- API key tetap hanya dibaca dari environment server.

## Test khusus

- Ekstraksi PDF text layer.
- PDF tanpa text layer ditolak sebagai suspected scan.
- UTF-8 PDF dan TXT mempertahankan bullet `•`, em dash `—`, dan huruf beraksen `é` tanpa mojibake `ΓÇ`.
- MIME/magic mismatch ditolak.
- Construct order dinormalisasi.
- Relationship dan source page invalid ditolak.
- Prompt injection source diposisikan sebagai data tidak tepercaya.
- Paritas migrasi dan backup behavior.

## Batas Tahap 2

Dropdown framework pada analisis, Analysis Schema v3, winning toggle, score feedback, dan replication planner belum diimplementasikan pada tahap ini. Semua itu tetap masuk Tahap 3 dan seterusnya sesuai rencana yang disetujui.

## Gate akhir

| Pemeriksaan | Hasil |
|---|---|
| `npm run lint` | Lulus, tanpa warning/error |
| `npm run typecheck` | Lulus |
| `npm test` | Lulus, 22/22 test |
| `npm run build` | Lulus, Next.js 16.3.5 Turbopack |
| Smoke `/frameworks` | HTTP 200 |
| Smoke `/api/frameworks/imports` | HTTP 200 |
| Smoke `/api/health` | HTTP 200 |
