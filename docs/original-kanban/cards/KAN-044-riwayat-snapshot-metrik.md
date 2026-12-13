# KAN-044 - Riwayat Snapshot Metrik

## Status

Deferred

## Tujuan

Menampilkan riwayat snapshot metrik publik untuk video yang sudah pernah dianalisis setelah fitur refresh P1 tersedia.

## Dependency

- KAN-043

## Acceptance Criteria

- Detail video menampilkan daftar snapshot metrik berdasarkan `scraped_at`.
- Perubahan views, likes, comments, shares, dan followers bila tersedia dapat dibandingkan.
- UI tidak menyatakan perubahan metrik sebagai retention, conversion, GMV, atau revenue.
- Snapshot lama tidak ditimpa.
- Empty state tersedia untuk video yang belum pernah direfresh.

## Test

- Component test daftar snapshot.
- Integration test beberapa refresh menghasilkan beberapa snapshot.
- Test copy UI tidak mengklaim metrik privat.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Riwayat snapshot terdokumentasi.
- Data historis tidak merusak skor MVP yang sudah tersimpan.
