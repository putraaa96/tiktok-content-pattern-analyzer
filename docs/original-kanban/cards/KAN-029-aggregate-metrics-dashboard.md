# KAN-029 - Aggregate Metrics Dashboard

## Status

Backlog

## Tujuan

Menampilkan agregasi lintas-video untuk membantu owner melihat pola umum sebelum membuka Pattern Insights mendalam.

## Dependency

- KAN-026

## Acceptance Criteria

- Dashboard menampilkan distribusi TOFU/MOFU/BOFU.
- Dashboard menampilkan rata-rata Content Score.
- Dashboard menampilkan rata-rata Public Performance Score.
- Dashboard menampilkan hook, angle, format, dan CTA yang paling sering muncul.
- Agregasi memakai hasil Quick Scan dan metrik tersimpan.
- Agregasi menghormati filter dashboard bila berlaku.

## Test

- Unit test kalkulasi agregat dari fixture.
- Integration test agregat berubah sesuai filter.
- Test data kosong menampilkan empty state yang jelas.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Query agregasi terdokumentasi.
- Tidak ada pengiriman ulang video ke AI untuk agregasi.
