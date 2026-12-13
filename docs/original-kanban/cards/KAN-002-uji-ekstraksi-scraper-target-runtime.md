# KAN-002 - Uji Ekstraksi Scraper di Target Runtime

## Status

Backlog

## Tujuan

Menguji apakah metadata, metrik publik, dan media sementara dapat diekstrak dari environment target Cloud Run tanpa melewati autentikasi, CAPTCHA, atau kontrol akses.

## Dependency

- KAN-001

## Acceptance Criteria

- Uji dijalankan terhadap 20 URL validation set.
- Data yang dicoba diambil hanya data publik: URL, video ID, username, caption, hashtag, tanggal publikasi, durasi, views, likes, comments, shares, followers bila tersedia, dan media sementara.
- Hasil sukses dan gagal dicatat per URL.
- Tidak ada percobaan bypass login, CAPTCHA, geo restriction, atau access control.
- Minimal 80% URL publik valid harus berhasil diproses agar gate dapat lulus.

## Test

- Jalankan ekstraksi di environment yang setara Cloud Run.
- Verifikasi log tidak memuat secret, cookie, atau data sensitif.
- Cocokkan beberapa hasil ekstraksi dengan halaman publik secara manual.

## Definition of Done

- Acceptance criteria terpenuhi.
- Success rate, latency kasar, dan error category terdokumentasi.
- Risiko perubahan struktur halaman TikTok dicatat.
- Rekomendasi lanjut atau stop tersedia untuk KAN-003.
