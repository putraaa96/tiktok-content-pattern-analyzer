# KAN-049 - Upload Video Manual Fallback

## Status

Deferred

## Tujuan

Menambahkan upload video manual sebagai fallback P1 ketika scraper tidak dapat mengambil media publik.

## Dependency

- MVP stabil

## Acceptance Criteria

- User dapat mengunggah video manual untuk dianalisis.
- Metadata publik yang tidak tersedia tidak diklaim sebagai aktual.
- Media upload tetap tunduk pada kebijakan TTL atau kebijakan penyimpanan yang disetujui.
- Quick Scan dapat berjalan dari file upload bila konfigurasi mengizinkan.
- UI membedakan sumber media upload dari scraping URL publik.

## Test

- Integration test upload file valid.
- Test file invalid ditolak dengan pesan jelas.
- Test cleanup media upload sesuai kebijakan.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Kebijakan privasi upload terdokumentasi.
- Fitur tetap P1 dan tidak mengubah scope MVP.
