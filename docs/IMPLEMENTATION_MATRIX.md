# Implementation Matrix KAN-001–KAN-050

Status: **Implemented**, **Adapted Local**, **Provider-Gated**, atau **Deferred Online**.

| KAN | Status | Implementasi |
|---|---|---|
| 001 | Provider-Gated | Format validation set tetap tersedia pada Kanban asli; pengujian URL menunggu provider publik/berizin. |
| 002 | Provider-Gated | Contract adapter tersedia; runtime test menunggu endpoint provider. |
| 003 | Implemented | URL flow gagal aman dan upload manual tetap dapat dipakai. |
| 004 | Implemented | Repository lokal, `.gitignore`, scripts, dan dokumentasi tersedia. |
| 005 | Implemented | Next.js, TypeScript, Tailwind CSS. |
| 006 | Implemented | `.env.example`, validasi placeholder, secret server-side. |
| 007 | Adapted Local | Supabase/RLS diganti SQLite single-owner untuk localhost. |
| 008 | Implemented | ESLint, typecheck, node tests, dan production build. |
| 009 | Deferred Online | Login tidak diperlukan pada localhost; wajib sebelum online. |
| 010 | Implemented | Form upload dan URL TikTok. |
| 011 | Implemented | Domain validation dan canonical URL. |
| 012 | Implemented | SHA-256, canonical URL unique, cache, dan idempotency key. |
| 013 | Implemented | State machine, progress, attempt, safe error, timestamps. |
| 014 | Adapted Local | Background in-process runner dan status polling. |
| 015 | Provider-Gated | `PublicSourceAdapter` tersedia tanpa bypass access control. |
| 016 | Implemented | Safe error, retry metadata, 429 retry, kegagalan terisolasi. |
| 017 | Implemented | Storage lokal dan TTL cleanup. |
| 018 | Implemented | Gemini provider terpisah; model Quick/Deep dari environment. |
| 019 | Implemented | Prompt/schema version 2.0.0 dan JSON normalization. |
| 020 | Implemented | Quick Scan otomatis setelah upload. |
| 021 | Implemented | Funnel primer/sekunder, reason, confidence, evidence timestamp. |
| 022 | Implemented | Rubric 25/20/20/15/10/10 dan score dihitung ulang server-side. |
| 023 | Implemented | Helper rate dan formula public performance deterministik. |
| 024 | Implemented | Halaman hasil lengkap. |
| 025 | Implemented | Cache, token, latency, configurable cost, dan AI events. |
| 026 | Implemented | Dashboard dan library analisis. |
| 027 | Implemented | Search, funnel filter, dan tag filter. |
| 028 | Implemented | AI tags tersimpan dan tag manual dapat diedit dari detail analisis. |
| 029 | Implemented | Total video, analisis, gagal, biaya, funnel. |
| 030 | Implemented | Pattern engine memakai hasil dan hash versi input. |
| 031 | Implemented | Pattern cards, sample, confidence, dan disclaimer. |
| 032 | Implemented | Status job, progress, dan safe error UI. |
| 033 | Implemented | Tombol manual Deep Analysis dan idempotensi. |
| 034 | Implemented | Deep prompt, normalization, claim validation, satu retry JSON. |
| 035 | Implemented | Media lokal reuse; refetch diarahkan ke provider adapter/upload. |
| 036 | Implemented | Budget telemetry dan guard Deep Analysis. |
| 037 | Implemented | Penyimpanan dan tampilan Deep result. |
| 038 | Implemented | Tests untuk URL, state machine, score, dan claim validator. |
| 039 | Adapted Local | Build/test tersedia; benchmark video perlu dilakukan dengan API key pengguna. |
| 040 | Implemented | Secret redaction, TTL, URL safety, dan compliance doc. |
| 041 | Deferred Online | Cloud Run sengaja tidak diterapkan untuk website localhost. |
| 042 | Implemented | README, operations, architecture, setup `.bat`. |
| 043 | Adapted Local | Snapshot metrik publik dapat diinput manual; refresh otomatis menunggu provider. |
| 044 | Implemented | `metric_snapshots` menyimpan histori pengambilan. |
| 045 | Implemented | Halaman perbandingan manual. |
| 046 | Implemented | Collection schema, API, dan UI. |
| 047 | Implemented | Bulk URL memvalidasi, mengkanonisasi, dan menduplikasi hingga 500 URL; analisis media tetap provider-gated. |
| 048 | Implemented | CSV export; halaman dapat dicetak menjadi PDF melalui browser. |
| 049 | Implemented | Upload manual menjadi jalur utama. |
| 050 | Implemented | 3–5 brief adaptasi berbasis evidence dengan limitations. |

## Tambahan di luar Kanban

- Import framework PDF/TXT/MD/paste dengan ekstraksi lokal, scan rejection, Framework Contract, preview, dan approval.
- Replication project dan segment.
- Validasi durasi/resolusi/format FFprobe.
- Penggabungan segment dengan FFmpeg.
- Validator maksimal 20–22 kata per segmen voice-over.
