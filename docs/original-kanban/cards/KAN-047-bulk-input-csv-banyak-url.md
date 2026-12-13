# KAN-047 - Bulk Input CSV atau Banyak URL

## Status

Deferred

## Tujuan

Menambahkan fitur P1 untuk memasukkan banyak URL melalui CSV atau daftar URL setelah MVP satu URL stabil.

## Dependency

- MVP stabil

## Acceptance Criteria

- User dapat memasukkan banyak URL dengan batas yang aman.
- Validasi dan canonicalization tetap berjalan per URL.
- Deduplikasi tetap mencegah job ganda.
- Error per URL ditampilkan jelas.
- Queue tidak melebihi kapasitas penggunaan awal tanpa konfigurasi eksplisit.

## Test

- Unit test parsing CSV atau daftar URL.
- Integration test bulk submit dengan URL valid, invalid, dan duplikat.
- Test rate atau capacity guard.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Fitur terdokumentasi sebagai P1.
- Biaya dan volume tetap terkendali.
