# KAN-032 - Status Job dan Pesan Error Dashboard

## Status

Backlog

## Tujuan

Menampilkan status job aktif atau gagal pada dashboard dengan pesan error aman dan aksi retry manual bila relevan.

## Dependency

- KAN-014
- KAN-026

## Acceptance Criteria

- Dashboard menampilkan job yang belum selesai.
- Dashboard menampilkan job gagal dengan pesan aman yang dapat ditindaklanjuti.
- Job retry scraper menampilkan status `Mencoba ulang`.
- Job gagal menyediakan aksi `Coba lagi` bila retry manual valid.
- Error teknis lengkap hanya masuk log/server, bukan UI.

## Test

- Component test status queued, scraping, retrying, quick analyzing, completed, dan failed.
- Integration test retry manual dari dashboard.
- Test pesan UI tidak memuat stack trace, secret, atau payload sensitif.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Loading dan error state dashboard tersedia.
- Job gagal tidak memblokir job lain.
