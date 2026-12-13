# KAN-015 - Scraper Adapter Data Publik

## Status

Backlog

## Tujuan

Menempatkan scraper di balik interface/provider adapter agar dapat diganti tanpa mengubah domain logic dan hanya mengambil data yang tampil publik.

## Dependency

- KAN-014

## Acceptance Criteria

- Interface scraper memisahkan domain logic dari provider scraping.
- Adapter menargetkan metadata, metrik publik, dan media sementara sesuai PRD.
- Scraper menyimpan waktu pengambilan metrik.
- Scraper tidak mencoba melewati login, CAPTCHA, geo restriction, atau kontrol akses.
- Hasil incomplete tetap diberi confidence yang sesuai pada tahap analisis.

## Test

- Contract test untuk interface scraper.
- Integration test terhadap fixture atau validation set yang diizinkan.
- Test memastikan error access control tidak dipaksa bypass.

## Definition of Done

- Acceptance criteria terpenuhi.
- Adapter dapat diganti dengan provider lain.
- Test relevan lulus.
- Batas data publik terdokumentasi.
