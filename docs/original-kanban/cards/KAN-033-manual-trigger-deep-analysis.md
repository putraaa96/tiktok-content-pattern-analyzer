# KAN-033 - Manual Trigger Deep Analysis

## Status

Backlog

## Tujuan

Menyediakan tombol Deep Analysis yang hanya dapat dijalankan manual setelah Quick Scan selesai.

## Dependency

- KAN-024

## Acceptance Criteria

- Tombol Deep Analysis hanya aktif setelah Quick Scan selesai.
- Klik tombol membuat tepat satu deep job.
- Status deep job menggunakan `DEEP_QUEUED`, `DEEP_ANALYZING`, `COMPLETED`, atau `FAILED`.
- Double click atau refresh tidak membuat deep job ganda.
- Deep Analysis tidak pernah berjalan otomatis pada MVP.
- POST `/api/videos/:id/deep-analysis` tersedia.

## Test

- Component test tombol disabled sebelum Quick Scan selesai.
- Integration test klik tombol membuat satu deep job.
- Test double click tidak membuat duplikasi.

## Definition of Done

- Acceptance criteria terpenuhi.
- Loading dan error state tersedia.
- Test relevan lulus.
- User memahami bahwa Deep Analysis adalah aksi manual.
