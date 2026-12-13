# KAN-041 - Cloud Run Deployment Readiness

## Status

Backlog

## Tujuan

Menyiapkan kesiapan deployment Cloud Run untuk web app dan worker endpoint dalam satu service MVP.

## Dependency

- KAN-039
- KAN-040

## Acceptance Criteria

- Build production berhasil.
- Konfigurasi Cloud Run mencakup environment variable, secret runtime, queue, storage, dan Supabase.
- Worker endpoint siap menerima request valid dari Cloud Tasks.
- Structured logs tersedia untuk event minimum PRD.
- Deployment tidak membutuhkan secret di repository.

## Test

- Dry run build production.
- Smoke test di environment staging atau setara.
- Test worker request valid dan invalid.
- Verifikasi log event minimum tercatat.

## Definition of Done

- Acceptance criteria terpenuhi.
- Deployment checklist terdokumentasi.
- Test relevan lulus.
- Rollback atau recovery note tersedia.
