# KAN-024 - Halaman Detail Hasil Quick Scan

## Status

Backlog

## Tujuan

Menampilkan detail video dan hasil Quick Scan lengkap setelah analisis selesai.

## Dependency

- KAN-021
- KAN-022
- KAN-023

## Acceptance Criteria

- Halaman detail menampilkan metrik publik, caption, username, tanggal publikasi, durasi, dan link sumber TikTok bila tersedia.
- Halaman menampilkan funnel, hook, format, angle, CTA, ringkasan isi, alasan performa, Content Score, Public Performance Score, confidence, dan tag.
- Detail skor menampilkan subskor Content Score, metrik pembentuk Performance Score, baseline, sample size, dan label provisional bila diperlukan.
- Data privat seperti retention, completion rate, saves, click, GMV, dan revenue tidak tampil sebagai data aktual.
- Error dan loading state tersedia.

## Test

- Component test semua section detail tampil dari fixture hasil Quick Scan.
- Integration test membuka detail setelah Quick Scan selesai.
- Test hasil dengan metadata sebagian hilang tetap tampil dengan confidence sesuai.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- UI berbahasa Indonesia dan responsif.
- Tidak ada klaim metrik privat atau sebab-akibat FYP.
