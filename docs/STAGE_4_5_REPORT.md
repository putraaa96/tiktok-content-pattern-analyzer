# Laporan Stage 4–5

## Hasil

Stage 4 selesai: Analysis Schema v3 membentuk seluruh hasil dengan istilah framework, `supportingFactors` dan improvement skor membawa `frameworkRefs`, indikator positif winning terlihat, serta aksi **Penyebab / Perlu diperbaiki / Contoh perbaikan** berada di samping skor. Feedback improvement dan contoh dibuat saat diminta, divalidasi server, lalu disimpan pada hasil analisis. Gate: lint lulus, typecheck lulus, 40/40 test lulus, build lulus, dan diagnostic schema Analysis live di Windows dilaporkan pengguna **DITERIMA + output valid**.

Stage 5 selesai untuk lingkup form dan planner: tombol replikasi dari analisis, form produk + gambar + USP + fakta + audiens, durasi 10/20/30/60, 1–6 variant, angle multi-select, pembagian round-robin, framework contract diteruskan ke planner, setiap segmen dipetakan ke construct, prompt baku per segmen, validator klaim/dialog, targeted repair, batch maksimal 12 segmen, telemetri termasuk thinking token, serta Copy/Download JSON per variant dan segmen. Migrasi v4 menambah referensi construct/pola pada segmen tanpa menghapus data lama. Gate: lint lulus, typecheck lulus, 47/47 test lulus, build lulus; diagnostic dry-run schema framework/analysis/planner/planner-image beserta varian `minItems`/`maxItems` lulus. Diagnostic planner live perlu dijalankan di Windows yang memiliki API key; key tidak tersedia di lingkungan build dan tidak disalin ke ZIP.

Estimasi beban planner: satu batch berisi maksimum 12 segmen dengan batas output 65.536 token. Kasus maksimum 6×60 detik menjadi 3 panggilan (masing-masing 2 variant × 6 segmen); perkiraan kasar per batch 8–25 ribu input token dan 12–35 ribu visible output token, sehingga total maksimum praktis sekitar 36–105 ribu visible output token, di luar thinking token. Nilai aktual dicatat dari `usageMetadata`; biaya memakai tarif env, tidak di-hardcode.

## Tes manual Stage 4 (maks. 10)

1. Jalankan `npm.cmd ci`, isi `.env.local`, lalu `npm.cmd run dev`.
2. Analisis tanpa framework; pastikan tertulis “Tanpa framework”, `frameworkAnalysis` kosong, dan tidak memakai framework aktif.
3. Analisis dengan framework AIDA; pastikan ringkasan, faktor winning, penyebab, dan saran memakai istilah AIDA serta construct ref valid.
4. Klik tiga aksi pada setiap skor; penyebab tampil langsung, improvement/contoh dibuat Gemini lalu tetap tampil setelah refresh.
5. Aktifkan “sudah winning” tanpa metrik; pastikan penjelasan tidak menyebut angka. Ulangi dengan metrik dan pastikan metrik hanya menjadi konteks, bukan Content Score.
6. Periksa tidak ada klaim “terbukti winning”, harga, diskon, testimoni, atau manfaat produk yang dibuat-buat.
7. Jalankan `npm.cmd run diag:gemini -- --schema=analysis`; schema resmi wajib **DITERIMA + output valid**.

## Tes manual Stage 5 (maks. 10)

1. Jalankan `npm.cmd run diag:gemini -- --schema=planner` dan `npm.cmd run diag:gemini -- --schema=planner-image`; schema resmi wajib **DITERIMA + output valid** (varian bounds boleh ditolak).
2. Dari hasil analisis klik **Buat Replikasi AI**, unggah PNG/JPG/WebP produk, lalu isi hanya USP/fakta yang benar.
3. Pilih 3 video, 30 detik, beberapa angle; pastikan muncul tepat 3 variant × 3 segmen dan angle dibagi round-robin.
4. Nilai kualitas: variant harus beda mekanisme hook/narasi/bukti/visual/CTA, bukan hanya parafrase, tetapi tetap mempertahankan pola sumber yang relevan.
5. Bila analisis memakai framework, pastikan tiap segmen memiliki construct ref valid dan urutannya masuk akal; tanpa framework semua ref harus kosong.
6. Periksa kontinuitas talent, produk/kemasan, lokasi, wardrobe, cahaya, kamera, dan audio antarsegmen; setiap prompt wajib menyebut gambar terlampir.
7. Hitung voice-over: maksimal 22 kata per segmen 10 detik; pastikan tidak ada harga/promo/testimoni/manfaat di luar input.
8. Uji **Copy prompt**, **Copy JSON**, dan **Download JSON** pada satu segmen dan satu variant; file harus JSON valid.
9. Buat 6 video × 60 detik; hasil harus tepat 36 segmen dan tidak ada segmen lebih dari 10 detik.
10. Buat project manual dari halaman Replication dan selesaikan upload/gabung; workflow lama harus tetap berfungsi.

## Asumsi

- Stage 5 mencakup form, perencanaan, penyimpanan, dan ekspor JSON. Upload hasil generator serta penggabungan per AI variant tetap menjadi Stage 6–7; workflow manual lama dipertahankan.
- Gambar produk wajib dan dikirim inline ke Gemini; gambar hanya referensi visual, sedangkan klaim hanya boleh berasal dari USP/fakta user.
- Route planner sinkron karena aplikasi local-first; UI menahan tombol selama batch berjalan.
- Angle `source` berarti mempertahankan angle kreatif sumber, bukan menyalin talent, kalimat, atau aset.
- `GEMINI_REPLICATION_MODEL` fallback ke `GEMINI_MODEL`; default contoh env tetap `gemini-3.5-flash-lite`.
- File `.env.local`, database, storage, `.next`, dan `node_modules` tidak pernah dimasukkan ke ZIP.
