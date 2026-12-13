# KAN-045 - Perbandingan Manual Multi-video

## Status

Deferred

## Tujuan

Menambahkan fitur P1 untuk membandingkan dua atau lebih video secara manual.

## Dependency

- MVP stabil

## Acceptance Criteria

- User dapat memilih dua atau lebih video dari dashboard.
- Perbandingan menampilkan metrik publik, Content Score, Public Performance Score, funnel, hook, angle, format, CTA, dan tag.
- Perbandingan tidak mengirim ulang video ke AI.
- Data yang hilang ditampilkan dengan jelas.
- UI tidak membuat klaim sebab-akibat.

## Test

- Component test tabel atau view perbandingan.
- Integration test memilih beberapa video dari dashboard.
- Test data sebagian hilang tetap tampil aman.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Fitur terdokumentasi sebagai P1.
- Perbandingan memakai data tersimpan.
