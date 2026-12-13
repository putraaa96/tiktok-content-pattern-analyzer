# KAN-021 - Klasifikasi Funnel Evidence dan Confidence

## Status

Backlog

## Tujuan

Menghasilkan klasifikasi funnel TOFU, MOFU, atau BOFU dengan alasan, funnel sekunder bila campuran, confidence, dan bukti ringkas dari bagian video.

## Dependency

- KAN-020

## Acceptance Criteria

- Funnel utama selalu salah satu dari TOFU, MOFU, atau BOFU.
- Funnel sekunder dapat disimpan ketika konten bersifat campuran.
- Setiap klasifikasi memiliki alasan dan confidence.
- BOFU didefinisikan sebagai niat komunikasi penjualan, bukan bukti penjualan.
- Bukti ringkas mengacu pada isi video tanpa wajib menyimpan transkrip penuh.

## Test

- Unit test validasi enum funnel dan confidence.
- Evaluation test pada contoh TOFU, MOFU, BOFU, dan mixed content.
- Test output tidak menyamakan BOFU dengan GMV atau conversion aktual.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Penjelasan funnel tampil konsisten di detail video.
- Tidak ada klaim sebab-akibat algoritmik FYP.
