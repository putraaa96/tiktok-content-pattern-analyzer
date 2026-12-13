# KAN-011 - Validasi Normalisasi dan Kanonisasi URL

## Status

Backlog

## Tujuan

Menerima variasi URL TikTok umum, mengubahnya menjadi URL kanonis, dan menolak URL yang invalid atau bukan TikTok dengan alasan jelas.

## Dependency

- KAN-010

## Acceptance Criteria

- Sistem menerima variasi URL TikTok publik yang umum.
- Sistem menghasilkan canonical URL dan platform video ID bila tersedia.
- URL kosong, domain palsu, private, dihapus, atau tidak dapat diakses menghasilkan pesan spesifik.
- URL bermasalah tidak memanggil AI.
- Validasi server-side menjadi sumber kebenaran.

## Test

- Unit test untuk variasi URL valid dan invalid.
- Integration test memastikan URL invalid tidak membuat panggilan AI atau job analisis.
- Test sanitasi output URL sebelum dirender.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test validasi dan normalisasi lulus.
- Pesan error aman dan dapat ditindaklanjuti.
- Canonicalization terdokumentasi.
