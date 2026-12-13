# KAN-020 - Eksekusi Quick Scan Otomatis

## Status

Backlog

## Tujuan

Menjalankan Quick Scan otomatis setelah scraping berhasil, menyimpan hasil terstruktur, dan menargetkan selesai maksimal 60 detik pada job normal setelah media dapat diakses.

## Dependency

- KAN-016
- KAN-019

## Acceptance Criteria

- Quick Scan berjalan otomatis hanya setelah scraping berhasil.
- Status berubah ke `QUICK_ANALYZING` lalu `QUICK_COMPLETED` atau `FAILED`.
- Hasil disimpan ke tabel `analyses` dengan prompt version, schema version, provider, model, token usage, latency, estimasi biaya, dan result JSON.
- Quick Scan di-cache berdasarkan video dan versi prompt.
- Deep Analysis tidak berjalan otomatis.

## Test

- Integration test happy path scrape sukses lalu Quick Scan tersimpan.
- Test scrape gagal tidak memanggil Quick Scan.
- Test cache mencegah panggilan AI berulang untuk video dan versi prompt yang sama.
- Performance test awal untuk target 60 detik pada job normal.

## Definition of Done

- Acceptance criteria terpenuhi.
- Loading dan error state tersedia.
- Test relevan lulus.
- Tidak ada API key di repository atau client bundle.
