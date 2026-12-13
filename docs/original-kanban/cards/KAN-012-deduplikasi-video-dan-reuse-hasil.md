# KAN-012 - Deduplikasi Video dan Reuse Hasil

## Status

Backlog

## Tujuan

Mencegah analisis ganda dengan mengenali video berdasarkan platform video ID atau canonical URL, lalu menampilkan hasil lama bila sudah tersedia.

## Dependency

- KAN-011

## Acceptance Criteria

- Video diidentifikasi menggunakan platform video ID bila tersedia.
- Jika video sudah dianalisis, sistem menampilkan hasil yang ada.
- User diberi pilihan membuka hasil lama.
- Refresh metrik penuh tidak masuk MVP dan ditandai sebagai P1.
- Proses dedupe aman terhadap submit bersamaan.

## Test

- Unit test matching platform video ID dan canonical URL.
- Integration test submit URL sama dua kali menghasilkan satu record video aktif.
- Test concurrent submit tidak membuat duplikasi job.

## Definition of Done

- Acceptance criteria terpenuhi.
- Constraint atau mekanisme idempotensi tersedia.
- Test relevan lulus.
- Perilaku dedupe terdokumentasi.
