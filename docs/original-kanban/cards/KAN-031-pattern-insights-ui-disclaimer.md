# KAN-031 - Pattern Insights UI dengan Disclaimer

## Status

Backlog

## Tujuan

Menampilkan Pattern Insights di dashboard dengan evidence, confidence, filter, dan disclaimer bahwa pola menunjukkan asosiasi, bukan sebab-akibat.

## Dependency

- KAN-030

## Acceptance Criteria

- GET `/api/patterns` membaca pola tersimpan.
- Setiap pattern card menampilkan pernyataan pola, jumlah sampel, video bukti, median metrik terkait, pembanding bila tersedia, dan confidence.
- Pattern Insights dapat difilter berdasarkan funnel dan tag.
- Dashboard menampilkan keterangan bahwa pola menunjukkan asosiasi, bukan sebab-akibat.
- Jika video kurang dari lima, UI menampilkan state bahwa data belum cukup.

## Test

- Component test pattern card lengkap.
- Integration test filter funnel dan tag.
- Test sample kurang dari lima menampilkan state data belum cukup.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Disclaimer asosiasi tampil jelas.
- UI tidak menyatakan pola sebagai penyebab pasti FYP.
