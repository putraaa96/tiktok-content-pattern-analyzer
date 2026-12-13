# KAN-009 - Login Privat Single Owner

## Status

Backlog

## Tujuan

Membatasi seluruh aplikasi agar hanya dapat diakses oleh owner melalui metode login sederhana yang aman, misalnya magic link Supabase.

## Dependency

- KAN-007

## Acceptance Criteria

- Semua halaman aplikasi memerlukan autentikasi.
- Email owner dibaca dari konfigurasi server.
- Pengguna non-owner ditolak dengan pesan aman.
- Session owner bertahan sesuai mekanisme auth.
- Tidak ada data aplikasi tampil sebelum login valid.

## Test

- Test login owner berhasil.
- Test email non-owner ditolak.
- Test halaman privat redirect atau menampilkan guard ketika belum login.

## Definition of Done

- Acceptance criteria terpenuhi.
- Loading state dan error state login tersedia.
- Test auth relevan lulus.
- Tidak ada secret auth di client selain key publik yang memang aman.
