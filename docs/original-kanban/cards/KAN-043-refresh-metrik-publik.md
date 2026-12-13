# KAN-043 - Refresh Metrik Publik

## Status

Deferred

## Tujuan

Menambahkan kemampuan P1 untuk memperbarui metrik publik pada video yang sudah pernah dianalisis.

## Dependency

- MVP stabil

## Acceptance Criteria

- User dapat meminta refresh metrik publik untuk video tersimpan.
- Refresh tidak menjalankan ulang Quick Scan secara otomatis.
- Snapshot metrik baru menyimpan waktu pengambilan.
- Jika video tidak lagi publik, sistem menampilkan error aman.
- Refresh tetap hanya mengambil data publik.

## Test

- Integration test refresh membuat metric snapshot baru.
- Test video tidak dapat diakses menghasilkan error tanpa memanggil AI.
- Test hasil Quick Scan lama tetap tersedia.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Status P1 tetap terpisah dari MVP.
- Dokumentasi refresh metrik diperbarui.
