# KAN-001 - Validation Set 20 URL Publik

## Status

Backlog

## Tujuan

Mengumpulkan validation set berisi 20 URL video TikTok publik dengan variasi durasi, jumlah views, kreator, dan usia posting untuk gate kelayakan scraper.

## Dependency

Tidak ada.

## Acceptance Criteria

- Tersedia daftar 20 URL TikTok publik.
- Set mencakup variasi durasi video, skala views, kreator, dan usia posting.
- Set tidak memuat video private, login-only, atau geo-restricted yang diketahui.
- Set disimpan sebagai data validasi teknis, bukan sebagai data produk final.

## Test

- Review manual memastikan setiap URL dapat dibuka secara publik dari browser tanpa login.
- Sampling metadata dasar dicatat untuk memverifikasi variasi validation set.

## Definition of Done

- Acceptance criteria terpenuhi.
- Validation set terdokumentasi dan dapat dipakai ulang.
- Tidak ada kredensial, cookie, atau data private yang disimpan.
- Catatan batasan validation set tersedia untuk kartu berikutnya.
