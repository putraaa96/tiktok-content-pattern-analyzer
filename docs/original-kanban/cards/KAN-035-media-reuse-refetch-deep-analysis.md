# KAN-035 - Media Reuse dan Refetch untuk Deep Analysis

## Status

Backlog

## Tujuan

Memastikan Deep Analysis dapat menggunakan media sementara yang masih tersedia atau mengambil ulang media bila file sementara telah dihapus.

## Dependency

- KAN-017
- KAN-033

## Acceptance Criteria

- Sistem mengecek ketersediaan media sebelum Deep Analysis.
- Jika media masih tersedia, sistem menggunakannya tanpa scrape ulang.
- Jika media sudah dihapus, sistem mengambil ulang media melalui scraper adapter.
- Refetch tetap mematuhi aturan data publik dan tidak melewati kontrol akses.
- Kegagalan refetch menghasilkan pesan error aman dan tidak memanggil AI.

## Test

- Integration test Deep Analysis memakai media yang masih tersedia.
- Integration test media hilang memicu refetch.
- Test refetch gagal tidak memanggil provider AI.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Media tetap mengikuti TTL maksimal 24 jam.
- Error refetch terdokumentasi dengan aman.
