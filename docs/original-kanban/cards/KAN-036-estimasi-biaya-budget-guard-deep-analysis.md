# KAN-036 - Estimasi Biaya Budget Guard Deep Analysis

## Status

Backlog

## Tujuan

Membatasi risiko biaya dengan estimasi biaya sebelum Deep Analysis dan peringatan internal pada 50%, 80%, dan 100% dari soft monthly budget.

## Dependency

- KAN-025
- KAN-033

## Acceptance Criteria

- User melihat estimasi biaya sebelum menjalankan Deep Analysis bila data harga tersedia.
- Soft monthly budget default US$20 dapat diatur lewat konfigurasi.
- Peringatan internal muncul saat pemakaian sekitar 50%, 80%, dan 100%.
- Ketika 100% tercapai, Deep Analysis dapat dinonaktifkan sementara sesuai konfigurasi.
- Quick Scan tetap berjalan bila masih diizinkan konfigurasi.

## Test

- Unit test kalkulasi pemakaian budget.
- Integration test threshold 50%, 80%, dan 100%.
- Test Deep Analysis diblokir ketika budget guard aktif.
- Test Quick Scan tidak ikut terblokir kecuali konfigurasi melarang.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Budget guard terdokumentasi.
- Pesan user aman dan jelas.
