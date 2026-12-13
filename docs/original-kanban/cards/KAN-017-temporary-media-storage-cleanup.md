# KAN-017 - Temporary Media Storage dan Cleanup

## Status

Backlog

## Tujuan

Menyimpan media pihak ketiga hanya sementara untuk pemrosesan AI, lalu menghapusnya segera setelah proses selesai atau paling lambat 24 jam.

## Dependency

- KAN-015

## Acceptance Criteria

- Temporary storage mendukung media video untuk pemrosesan sementara.
- `MEDIA_TTL_HOURS` mengatur batas simpan, default 24 jam.
- Cleanup tidak menghapus metadata, metrik, thumbnail yang diizinkan, URL sumber, atau hasil analisis.
- Detail video menyediakan link kembali ke sumber TikTok.
- Deep Analysis dapat mendeteksi media sudah dihapus dan memicu refetch pada kartu terkait.

## Test

- Integration test media tersimpan sementara lalu dihapus oleh cleanup.
- Test metadata dan hasil analisis tetap ada setelah cleanup.
- Test konfigurasi TTL invalid ditolak.

## Definition of Done

- Acceptance criteria terpenuhi.
- Cleanup terjadwal atau terpanggil secara andal.
- Test relevan lulus.
- Kebijakan penyimpanan media terdokumentasi.
