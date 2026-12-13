# KAN-027 - Filter dan Pencarian Dashboard

## Status

Backlog

## Tujuan

Membuat dashboard dapat difilter dan dicari agar hasil analisis banyak video mudah dibandingkan.

## Dependency

- KAN-026

## Acceptance Criteria

- Filter tersedia untuk username kreator, funnel, jenis hook, format, angle, CTA, tag, dan rentang tanggal analisis.
- Pencarian minimal mencakup username, caption, dan tag.
- Kombinasi filter dapat digunakan bersamaan.
- State filter tidak merusak akses ke detail video.
- Empty state dan error state tersedia.

## Test

- Unit test query builder filter.
- Integration test pencarian username, caption, dan tag.
- Component test empty state ketika tidak ada hasil.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Performa query tetap wajar untuk 1.000 record.
- UI filter berbahasa Indonesia dan responsif.
