# Kanban - TikTok Content Pattern Analyzer

Sumber kebutuhan: `PRD_TikTok_Content_Pattern_Analyzer.md` yang dilampirkan user.

Catatan scope:
- Board ini dibuat ulang dari awal dan tidak memakai Kanban dari chat sebelumnya.
- Fase saat ini hanya menyiapkan struktur Kanban lokal.
- Jangan mulai coding aplikasi sebelum ada konfirmasi user.
- Jangan membuat repository GitHub sebelum ada konfirmasi user.
- Fitur P1 dicatat sebagai `Deferred` karena PRD menempatkannya setelah MVP stabil.

## Kolom Status

- `Backlog`: belum dikerjakan.
- `Ready`: siap diambil setelah dependency selesai.
- `In Progress`: sedang dikerjakan.
- `Review`: menunggu verifikasi.
- `Done`: selesai sesuai Definition of Done.
- `Blocked`: tertahan oleh dependency eksternal atau keputusan user.
- `Deferred`: sengaja ditunda setelah MVP stabil.

## Epic 0 - Scraper Feasibility Gate

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-001 | [Validation set 20 URL publik](cards/KAN-001-validation-set-20-url-publik.md) | Backlog | Tidak ada |
| KAN-002 | [Uji ekstraksi scraper di target runtime](cards/KAN-002-uji-ekstraksi-scraper-target-runtime.md) | Backlog | KAN-001 |
| KAN-003 | [Keputusan feasibility gate scraper](cards/KAN-003-keputusan-feasibility-gate-scraper.md) | Backlog | KAN-002 |

## Epic 1 - Project Foundation

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-004 | [Fondasi repository lokal dan branching](cards/KAN-004-fondasi-repository-lokal-dan-branching.md) | Backlog | KAN-003 |
| KAN-005 | [Setup Next.js TypeScript Tailwind](cards/KAN-005-setup-nextjs-typescript-tailwind.md) | Backlog | KAN-004 |
| KAN-006 | [Konfigurasi environment dan secret](cards/KAN-006-konfigurasi-environment-dan-secret.md) | Backlog | KAN-005 |
| KAN-007 | [Supabase schema auth dan RLS](cards/KAN-007-supabase-schema-auth-dan-rls.md) | Backlog | KAN-006 |
| KAN-008 | [CI lint type-check dan test](cards/KAN-008-ci-lint-typecheck-dan-test.md) | Backlog | KAN-005 |

## Epic 2 - URL Ingestion dan Background Jobs

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-009 | [Login privat single owner](cards/KAN-009-login-privat-single-owner.md) | Backlog | KAN-007 |
| KAN-010 | [Form input URL TikTok](cards/KAN-010-form-input-url-tiktok.md) | Backlog | KAN-009 |
| KAN-011 | [Validasi normalisasi dan kanonisasi URL](cards/KAN-011-validasi-normalisasi-kanonisasi-url.md) | Backlog | KAN-010 |
| KAN-012 | [Deduplikasi video dan reuse hasil](cards/KAN-012-deduplikasi-video-dan-reuse-hasil.md) | Backlog | KAN-011 |
| KAN-013 | [State machine analysis job](cards/KAN-013-state-machine-analysis-job.md) | Backlog | KAN-012 |
| KAN-014 | [Queue worker dan status polling](cards/KAN-014-queue-worker-dan-status-polling.md) | Backlog | KAN-013 |
| KAN-015 | [Scraper adapter data publik](cards/KAN-015-scraper-adapter-data-publik.md) | Backlog | KAN-014 |
| KAN-016 | [Retry scraper dan safe error handling](cards/KAN-016-retry-scraper-safe-error-handling.md) | Backlog | KAN-015 |
| KAN-017 | [Temporary media storage dan cleanup](cards/KAN-017-temporary-media-storage-cleanup.md) | Backlog | KAN-015 |

## Epic 3 - Quick Scan dan Scoring

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-018 | [AI provider adapter dan routing model](cards/KAN-018-ai-provider-adapter-routing-model.md) | Backlog | KAN-006 |
| KAN-019 | [Schema prompt dan versioning Quick Scan](cards/KAN-019-schema-prompt-versioning-quick-scan.md) | Backlog | KAN-018 |
| KAN-020 | [Eksekusi Quick Scan otomatis](cards/KAN-020-eksekusi-quick-scan-otomatis.md) | Backlog | KAN-016, KAN-019 |
| KAN-021 | [Klasifikasi funnel evidence dan confidence](cards/KAN-021-klasifikasi-funnel-evidence-confidence.md) | Backlog | KAN-020 |
| KAN-022 | [Content Score rubric terversi](cards/KAN-022-content-score-rubric-terversi.md) | Backlog | KAN-020 |
| KAN-023 | [Public Performance Score deterministik](cards/KAN-023-public-performance-score-deterministik.md) | Backlog | KAN-020 |
| KAN-024 | [Halaman detail hasil Quick Scan](cards/KAN-024-halaman-detail-hasil-quick-scan.md) | Backlog | KAN-021, KAN-022, KAN-023 |
| KAN-025 | [Caching dan telemetry biaya AI](cards/KAN-025-caching-telemetry-biaya-ai.md) | Backlog | KAN-018, KAN-020 |

## Epic 4 - Dashboard Tags dan Pattern Engine

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-026 | [Dashboard pustaka analisis](cards/KAN-026-dashboard-pustaka-analisis.md) | Backlog | KAN-024 |
| KAN-027 | [Filter dan pencarian dashboard](cards/KAN-027-filter-dan-pencarian-dashboard.md) | Backlog | KAN-026 |
| KAN-028 | [Tag AI yang dapat diedit](cards/KAN-028-tag-ai-yang-dapat-diedit.md) | Backlog | KAN-020, KAN-026 |
| KAN-029 | [Aggregate metrics dashboard](cards/KAN-029-aggregate-metrics-dashboard.md) | Backlog | KAN-026 |
| KAN-030 | [Pattern engine dari data tersimpan](cards/KAN-030-pattern-engine-data-tersimpan.md) | Backlog | KAN-023, KAN-028, KAN-029 |
| KAN-031 | [Pattern Insights UI dengan disclaimer](cards/KAN-031-pattern-insights-ui-disclaimer.md) | Backlog | KAN-030 |
| KAN-032 | [Status job dan pesan error dashboard](cards/KAN-032-status-job-pesan-error-dashboard.md) | Backlog | KAN-014, KAN-026 |

## Epic 5 - Deep Analysis

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-033 | [Manual trigger Deep Analysis](cards/KAN-033-manual-trigger-deep-analysis.md) | Backlog | KAN-024 |
| KAN-034 | [Schema prompt dan validasi Deep Analysis](cards/KAN-034-schema-prompt-validasi-deep-analysis.md) | Backlog | KAN-018, KAN-033 |
| KAN-035 | [Media reuse dan refetch untuk Deep Analysis](cards/KAN-035-media-reuse-refetch-deep-analysis.md) | Backlog | KAN-017, KAN-033 |
| KAN-036 | [Estimasi biaya budget guard Deep Analysis](cards/KAN-036-estimasi-biaya-budget-guard-deep-analysis.md) | Backlog | KAN-025, KAN-033 |
| KAN-037 | [Penyimpanan dan tampilan hasil Deep Analysis](cards/KAN-037-penyimpanan-tampilan-hasil-deep-analysis.md) | Backlog | KAN-034, KAN-035, KAN-036 |

## Epic 6 - QA Deployment dan Handoff

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-038 | [Acceptance test MVP](cards/KAN-038-acceptance-test-mvp.md) | Backlog | KAN-037, KAN-031, KAN-032 |
| KAN-039 | [Performance test MVP](cards/KAN-039-performance-test-mvp.md) | Backlog | KAN-038 |
| KAN-040 | [Security privacy dan compliance review](cards/KAN-040-security-privacy-compliance-review.md) | Backlog | KAN-038 |
| KAN-041 | [Cloud Run deployment readiness](cards/KAN-041-cloud-run-deployment-readiness.md) | Backlog | KAN-039, KAN-040 |
| KAN-042 | [Operational README dan handoff Antigravity](cards/KAN-042-operational-readme-handoff-antigravity.md) | Backlog | KAN-041 |

## Deferred P1 Backlog

| Kode | Kartu | Status | Dependency |
|---|---|---|---|
| KAN-043 | [Refresh metrik publik](cards/KAN-043-refresh-metrik-publik.md) | Deferred | MVP stabil |
| KAN-044 | [Riwayat snapshot metrik](cards/KAN-044-riwayat-snapshot-metrik.md) | Deferred | KAN-043 |
| KAN-045 | [Perbandingan manual multi-video](cards/KAN-045-perbandingan-manual-multivideo.md) | Deferred | MVP stabil |
| KAN-046 | [Collection atau proyek video](cards/KAN-046-collection-proyek-video.md) | Deferred | MVP stabil |
| KAN-047 | [Bulk input CSV atau banyak URL](cards/KAN-047-bulk-input-csv-banyak-url.md) | Deferred | MVP stabil |
| KAN-048 | [Export CSV atau PDF](cards/KAN-048-export-csv-pdf.md) | Deferred | MVP stabil |
| KAN-049 | [Upload video manual fallback](cards/KAN-049-upload-video-manual-fallback.md) | Deferred | MVP stabil |
| KAN-050 | [Rekomendasi konsep adaptasi konten](cards/KAN-050-rekomendasi-konsep-adaptasi-konten.md) | Deferred | MVP stabil |

## Guardrail dari PRD

- Tidak memakai OAuth akun TikTok pada MVP.
- Tidak mengambil data private, login-only, geo-restricted, atau data yang membutuhkan bypass kontrol akses.
- Tidak mengklaim retention, completion rate, saves, klik produk, order, GMV, atau revenue sebagai data aktual.
- Deep Analysis tidak berjalan otomatis.
- Pattern Insights menunjukkan asosiasi, bukan sebab-akibat.
- Media pihak ketiga hanya sementara dan dihapus paling lambat 24 jam.
