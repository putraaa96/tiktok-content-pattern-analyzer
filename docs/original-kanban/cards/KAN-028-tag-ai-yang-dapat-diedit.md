# KAN-028 - Tag AI yang Dapat Diedit

## Status

Backlog

## Tujuan

Menyediakan tag AI yang dapat dikoreksi owner tanpa ditimpa proses AI berikutnya tanpa konfirmasi.

## Dependency

- KAN-020
- KAN-026

## Acceptance Criteria

- Kategori tag awal tersedia: brand, kategori produk, audiens, funnel, hook type, content format, communication angle, CTA type, dan tone.
- User dapat menambahkan, mengganti, atau menghapus tag.
- Tag menyimpan source `ai` atau `user`.
- Tag koreksi user ditandai `locked_by_user`.
- Proses AI berikutnya tidak menimpa tag terkunci tanpa konfirmasi.
- PATCH `/api/videos/:id/tags` tersedia.

## Test

- Unit test normalisasi nama tag.
- Integration test edit tag tersimpan.
- Test AI update tidak menimpa tag `locked_by_user`.
- Test event `tag_edited` tercatat.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Loading dan error state edit tag tersedia.
- Perilaku lock tag terdokumentasi.
