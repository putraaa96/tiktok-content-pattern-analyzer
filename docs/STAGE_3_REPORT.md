# Laporan Tahap 3 — Analysis v3 dan Konteks Winning

## Status

Tahap 3 selesai diimplementasikan. Quick Scan sekarang menerima framework opsional dan konteks winning manual, Deep Analysis mewarisi konteks analisis sumber, dan hasil Analysis v3 membentuk seluruh halaman analisis. Content Score tetap memakai rubrik 100 poin dan tidak dipengaruhi metrik.

## Perubahan utama

### Input analisis

- Dropdown hanya memuat framework version aktif/ready yang mempunyai `contract_json` dan `contract_sha256`.
- Pilihan default adalah **Tanpa framework**; API dan runner tidak fallback ke framework aktif.
- Toggle **Video ini sudah winning menurut data saya** boleh aktif tanpa angka.
- Metrik manual opsional: views, likes, comments, shares, orders, dan GMV.
- Nilai kosong disimpan sebagai `NULL`, bukan nol. Snapshot manual mendapat id yang direferensikan dari konteks analisis.
- Hash konteks memasukkan deklarasi dan nilai metrik, tetapi tidak memasukkan id snapshot supaya submit dengan nilai identik tetap idempoten.

### Analysis v3

- Response schema Gemini resmi bebas `minItems` dan `maxItems`.
- Kardinalitas dipaksa oleh prompt, Zod lokal, validasi semantik, dan satu targeted repair.
- Output mempunyai `creativeAnatomy`, `winningPotential`, evidence id/status, Content Score tetap, `frameworkAnalysis`, `patternsToReplicate`, brief, konteks performa, dan limitation.
- Bila memakai framework, `frameworkAnalysis` wajib tepat satu entri per construct dan urutannya harus sama dengan contract.
- `supportingFactors.frameworkRefs` wajib mengarah ke construct valid; tanpa framework, `frameworkAnalysis` dan refs wajib kosong.
- Saat toggle winning aktif tanpa metrik, narasi winning tidak boleh menyebut angka.
- Deklarasi dan metrik hanya menjadi konteks narasi; `performanceContext.usedForScore` selalu `false`.
- Output Gemini divalidasi sebelum diterima. Kegagalan schema, referensi, jumlah item, atau klaim memicu targeted repair memakai file Gemini yang sama; kegagalan kedua menghentikan job.

### Feedback per skor

- Penyebab dibuat bersama analisis awal.
- Aksi **Perlu diperbaiki** dan **Contoh perbaikan** memanggil Gemini saat pertama dibuka.
- Hasil feedback divalidasi, disimpan pada `result_json`, dan dipakai dari cache pada klik berikutnya.
- Improvement mempunyai `frameworkRefs`; wajib terisi ketika analisis memakai framework dan wajib kosong ketika tanpa framework.

### Kompatibilitas

- Hasil schema lama dinormalisasi ke bentuk v3 saat dibaca, sehingga detail, compare, pattern, library, dan export lama tetap dapat digunakan.
- Query funnel memakai `COALESCE` antara path v3 dan path lama.
- Deep Analysis tidak lagi memakai framework global; framework dan winning context diwarisi dari analysis id sumber.
- Editor snapshot video dan API metrics kini mengenal `orders` serta `gmv` dan memvalidasi nilai nullable/non-negatif.

### Diagnostic Gemini

`npm run diag:gemini` sekarang mendaftarkan schema `framework` dan `analysis`. Masing-masing menguji schema resmi serta varian `minItems-only`, `maxItems-only`, dan `maxItems-small`. Jalankan `--dry-run` untuk pemeriksaan lokal tanpa kuota API.

## Verifikasi

- `npm run lint`: lulus tanpa warning ESLint.
- `npm run typecheck`: lulus.
- `npm test`: 36/36 lulus.
- `npm run build`: lulus; `/analyze` terdeteksi sebagai route dinamis.
- `npm run diag:gemini -- --dry-run --schema=all`: framework dan analysis masing-masing memuat schema resmi serta tiga varian diagnostic.
- Smoke HTTP production: `/`, `/analyze`, `/frameworks`, dan `/api/health` masing-masing mengembalikan HTTP 200.

Tes baru mencakup schema Analysis v3 tanpa array bounds, paritas migrasi v0/v1/v2 ke database baru, no-framework semantics, context hashing, winning tanpa metrik, contract order/reference, metrics nullable/orders/GMV, dan registry diagnostic.

## Batas Tahap 3

Replication planner AI, variasi 1–6 video, angle multi-select, pemetaan segment ke construct, product image multimodal, validator klaim/dialog planner, serta Copy/Download JSON termasuk Tahap 4/5 sesuai rencana. Replication manual lama tetap dipertahankan.
