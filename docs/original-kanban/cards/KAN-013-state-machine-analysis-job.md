# KAN-013 - State Machine Analysis Job

## Status

Backlog

## Tujuan

Menerapkan status job minimum agar proses scraping, Quick Scan, Deep Analysis, retry, selesai, dan gagal dapat dilacak secara konsisten.

## Dependency

- KAN-012

## Acceptance Criteria

- Status minimum tersedia: `QUEUED`, `SCRAPING`, `SCRAPE_RETRYING`, `QUICK_ANALYZING`, `QUICK_COMPLETED`, `DEEP_QUEUED`, `DEEP_ANALYZING`, `COMPLETED`, dan `FAILED`.
- Transisi status valid dikendalikan server-side.
- Job menyimpan `attempt_count`, `error_code`, `error_message_safe`, `started_at`, dan `completed_at`.
- Job idempotent agar retry tidak membuat analisis ganda.
- Kegagalan satu job tidak memblokir job lain.

## Test

- Unit test transisi status valid dan invalid.
- Integration test job gagal tidak memengaruhi job lain.
- Test idempotensi retry.

## Definition of Done

- Acceptance criteria terpenuhi.
- State machine terdokumentasi.
- Test relevan lulus.
- Error teknis tersimpan di log dan pesan UI tetap aman.
