# KAN-023 - Public Performance Score Deterministik

## Status

Backlog

## Tujuan

Menghitung Public Performance Score secara deterministik dari metrik publik, baseline relevan, dan label confidence tanpa ditentukan langsung oleh AI.

## Dependency

- KAN-020

## Acceptance Criteria

- Metrik turunan minimum tersedia: like rate, comment rate, share rate, engagement rate, view velocity bila tanggal tersedia, dan view-to-follower bila followers tersedia.
- Formula dasar mengikuti PRD: 35% View Index, 25% Like Rate Index, 15% Comment Rate Index, 25% Share Rate Index.
- Index dinormalisasi 0-100 terhadap kelompok pembanding relevan.
- Kelompok utama memakai funnel yang sama; tag kategori/brand dipakai hanya jika sampel cukup.
- Jika pembanding kurang dari lima video, skor diberi label `Provisional - baseline rendah`.
- Formula dan benchmark disimpan dalam konfigurasi, bukan hard-coded di UI.

## Test

- Unit test kalkulasi rate dan engagement.
- Unit test formula berbobot dan normalisasi index.
- Test baseline rendah menghasilkan label provisional.
- Test zero views dan metadata hilang tidak menyebabkan error.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Detail skor menampilkan metrik pembentuk, baseline, sample size, dan confidence.
- Skor BOFU tidak diklaim sebagai performa penjualan.
