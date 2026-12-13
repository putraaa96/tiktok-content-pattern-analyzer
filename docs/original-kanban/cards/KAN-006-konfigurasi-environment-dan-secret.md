# KAN-006 - Konfigurasi Environment dan Secret

## Status

Backlog

## Tujuan

Membuat konfigurasi environment yang aman untuk owner email, Supabase, AI provider, storage, Cloud Tasks, budget, TTL media, dan batas retry.

## Dependency

- KAN-005

## Acceptance Criteria

- `.env.example` berisi semua nama variable dari PRD dengan contoh nonrahasia.
- Konfigurasi server-side memvalidasi variable wajib.
- Secret produksi tidak disimpan di repository.
- `QUICK_AI_PROVIDER`, `QUICK_MODEL`, `DEEP_AI_PROVIDER`, dan `DEEP_MODEL` dapat diganti via konfigurasi.
- `MONTHLY_BUDGET_USD`, `MEDIA_TTL_HOURS`, dan `SCRAPER_MAX_ATTEMPTS` tersedia.

## Test

- Unit test validasi konfigurasi untuk nilai lengkap, kosong, dan invalid.
- Pemeriksaan build memastikan secret server-side tidak masuk client bundle.

## Definition of Done

- Acceptance criteria terpenuhi.
- Dokumentasi environment diperbarui.
- Test relevan lulus.
- Tidak ada secret nyata di repository.
