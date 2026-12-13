# KAN-030 - Pattern Engine dari Data Tersimpan

## Status

Backlog

## Tujuan

Membangun engine yang membuat pattern report dari hasil Quick Scan dan metrik tersimpan, bukan dengan mengirim ulang seluruh video.

## Dependency

- KAN-023
- KAN-028
- KAN-029

## Acceptance Criteria

- Pattern Insights mulai dibuat setelah minimal lima video dapat dibandingkan.
- Engine memakai hasil Quick Scan terstruktur dan metric snapshots tersimpan.
- Setiap pola memuat pernyataan pola, sample size, video bukti, median metrik terkait, perbandingan dengan kelompok lain bila tersedia, dan confidence.
- Pola dapat difilter berdasarkan funnel dan tag.
- Input version hash disimpan pada `pattern_reports`.

## Test

- Unit test pattern tidak dibuat saat sample size kurang dari lima.
- Unit test median metrik dan perbandingan kelompok.
- Integration test POST `/api/patterns/refresh` membuat report dari data tersimpan.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Tidak ada video mentah dikirim ulang untuk membuat pattern.
- Confidence dan sample size selalu tersimpan.
