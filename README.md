> **English summary:** A local Next.js app that analyses short videos against a content framework. FFmpeg extracts timestamped frames, local Whisper transcribes speech, and an LLM returns schema-validated JSON (100-point Content Score, evidence-labelled breakdown, adaptation briefs). It includes a library, comparison, CSV export, a pattern engine and a replication workflow. Setup instructions below are in Indonesian.

# TikTok Content Pattern Analyzer — Vikey Lokal

Aplikasi Next.js lokal dengan SQLite bawaan Node 24, FFmpeg dan Whisper lokal. Semua request AI eksternal memakai Vikey; MP4 diekstrak menjadi frame bertimestamp dan draf transkrip sebelum dianalisis.

## Instalasi di Windows

1. Ekstrak ZIP ke folder baru. **Jika melanjutkan database lama**, tutup aplikasi dan salin folder `data/` serta `storage/` dari instalasi sebelumnya ke folder baru ini (jangan menimpa database saat aplikasi masih berjalan).
2. Pastikan Node.js 24, FFmpeg, FFprobe, dan filter `whisper` tersedia: `ffmpeg -hide_banner -filters | findstr /i whisper`.
3. Simpan model Whisper multibahasa `ggml-base.bin` ke `local-models/ggml-base.bin`. Model sengaja tidak dibundel dalam ZIP. Sumber model: https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin . Jangan gunakan model `base.en` untuk Bahasa Indonesia.
4. Salin `.env.example` menjadi `.env.local`, lalu isi `VIKEY_API_KEY`. Model default `gemini/gemini-3.8-flash` dapat diubah di `.env.local`. **Jika .env.local lama sudah ada**, ganti konfigurasi GOOGLE_GEMINI_API_KEY/GEMINI_MODEL ke VIKEY_API_KEY/VIKEY_MODEL; setup tidak menimpanya.
5. Jalankan `setup-windows.bat`, lalu `start-local.bat`. Buka http://localhost:3000.
6. Jalankan Quick Scan pada video baru dengan ucapan, dan cek transkrip serta bukti visual. Coba video musik saja untuk memastikan tidak ada dialog yang direka. Deep Analysis dan replikasi dapat diuji sesudah itu.

Di PowerShell gunakan `npm.cmd`, misalnya `npm.cmd run typecheck`. Perintah verifikasi: `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test`, `npm.cmd run build`, `npm.cmd run diag:vikey` (diagnostik ini tidak memakai saldo).

## Cara kerja AI dan keterbatasan

- Vikey menerima gambar dan teks; pada tes pengguna, `video_url` dan `input_audio` menghasilkan `unsupported_modality`. Karena itu FFmpeg mengekstrak maksimal 10 frame untuk Quick Scan atau 24 frame untuk Deep Analysis, tersebar hingga akhir video; Whisper filter di komputer Anda menyalin ucapan ke SRT bertimestamp. Keduanya dikirim bersama ke Vikey.
- Sampling frame bisa melewatkan cut/transisi di antara frame. Transkrip Whisper bisa salah atau mengarang kata pada musik; periksa hasil sebelum memakai dialog dalam replikasi. Bila transkripsi gagal, analisis gagal dengan pesan jelas, tidak diam-diam berlanjut tanpa audio.
- Vikey menerima `json_object`, tetapi dalam tes pengguna mengabaikan schema strict. Schema ditulis di prompt dan hasil selalu divalidasi di server; kesalahan diperbaiki lewat request terarah maksimal dua kali. Bukti klaim, format output, dan batas dialog tetap dijaga.
- Harga per juta token harus diisi sendiri di `.env.local` bila ingin estimasi USD dan budget guard bernilai. Tarif Vikey dan saldo aktual dilihat di dashboard Vikey; output token termasuk token berpikir sehingga tidak dihitung dua kali.
- Media sementara hasil ekstraksi dihapus setelah request; file model lokal tidak termasuk ZIP. Data lama di SQLite tidak dimigrasi atau dihapus oleh perubahan provider.

## Fitur


- Upload MP4, MOV, WebM, dan MKV.
- Metadata FFprobe dan deduplikasi SHA-256.
- Background job dengan status, retry metadata, error aman, dan idempotensi.
- Quick Scan dengan pilihan framework opsional; pilihan “Tanpa framework” tidak pernah fallback ke framework lain.
- Deep Analysis mewarisi framework dan konteks winning dari analisis sumber.
- Prompt, schema, dan rubric versioning.
- Import framework PDF/TXT/MD atau paste teks melalui staging: ekstraksi lokal, deteksi PDF scan, normalisasi Vikey, validasi server, preview, lalu approve.
- Framework Contract JSON dengan construct berurutan, relationship, evidence rules, source pages, limitation, dan ambiguity.
- Analysis schema v4 dengan prompt Vikey v5: creative anatomy, evidence berlabel, winning potential yang jujur, analisis per konstruk, dan Content Score tetap 100 poin.
- Toggle “video ini sudah winning menurut data saya” dengan metrik manual opsional (termasuk orders dan GMV); konteks performa tidak masuk Content Score.
- Penyebab skor tersedia langsung; saran dan contoh perbaikan dibuat saat diminta lalu disimpan ke hasil analisis.
- Validator klaim privat serta batas 20–22 kata per segmen dialog.
- Tiga sampai lima brief adaptasi.
- Library, filter, CSV export, comparison, collection, dan tag.
- Cache berdasarkan video, framework, mode, prompt, dan schema version.
- Telemetry token, latency, estimasi biaya, serta monthly budget guard.
- Pattern engine dari data tersimpan tanpa mengirim ulang video.
- AI replication workflow: upload/re-upload hasil Flow per segmen dan variant, validasi FFprobe (durasi, resolusi, format), pengurutan segmen, penggabungan FFmpeg per variant, retry, serta download video final.
- Replication manual lama tetap tersedia dan tidak bercampur dengan tabel upload AI variant.
- TTL cleanup untuk media sementara.

## Catatan URL TikTok

Aplikasi tidak mencoba melewati login, CAPTCHA, geo restriction, atau kontrol akses TikTok. Input URL disediakan melalui provider adapter. Sampai endpoint provider publik/berizin dikonfigurasi, gunakan upload video manual.

## Data lokal

- Database: `data/tiktok-analyzer.db`
- Backup otomatis sebelum migrasi DB lama: `data/backup-before-migrations/`
- Video sementara: `storage/uploads`
- Sumber framework: `storage/frameworks`
- Replication: `storage/replication`
- Export: `storage/exports`

Backup cukup dilakukan dengan menutup aplikasi lalu menyalin folder `data` dan `storage/replication`.

PDF framework harus mempunyai text layer. PDF hasil scan ditolak dengan pesan untuk memakai file yang sudah di-OCR atau jalur Paste teks. TXT/MD harus UTF-8.

## Keamanan

- Jangan mengirimkan `.env.local` kepada orang lain.
- `.env.local`, database, dan media telah masuk `.gitignore`.
- Website hanya ditujukan untuk `localhost` pada versi ini.
- Hasil AI harus diperlakukan sebagai analisis, bukan fakta performa privat.

Lihat `docs/IMPLEMENTATION_MATRIX.md`, `docs/ARCHITECTURE.md`, dan `docs/OPERATIONS.md` untuk detail teknis.

Dokumen `docs/STAGE_*` mencatat tahap lama dan menggunakan konfigurasi Google saat itu. Petunjuk yang berlaku untuk ZIP ini ada di README dan `docs/VIKEY_MIGRATION.md`.
