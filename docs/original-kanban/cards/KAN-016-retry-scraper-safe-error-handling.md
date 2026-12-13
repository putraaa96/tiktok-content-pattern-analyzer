# KAN-016 - Retry Scraper dan Safe Error Handling

## Status

Backlog

## Tujuan

Menerapkan retry otomatis scraper maksimal tiga kali dengan jeda bertahap, status yang jelas, dan pesan error yang aman.

## Dependency

- KAN-015

## Acceptance Criteria

- Scraper retry otomatis maksimal tiga kali.
- UI menampilkan status `Mencoba ulang` saat retry berjalan.
- Jika seluruh percobaan gagal, status menjadi `Gagal mengambil video`.
- URL dan log error aman disimpan untuk retry manual.
- AI tidak dipanggil jika media belum berhasil diperoleh.
- POST `/api/jobs/:id/retry` tersedia untuk job gagal.

## Test

- Integration test kegagalan sementara berhasil setelah retry.
- Integration test gagal permanen berhenti setelah tiga percobaan.
- Test memastikan AI tidak dipanggil sebelum media tersedia.
- Test retry manual pada job gagal.

## Definition of Done

- Acceptance criteria terpenuhi.
- Error state dan loading state tersedia.
- Test relevan lulus.
- Log tidak menyimpan secret atau data sensitif.
