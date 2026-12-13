# Migrasi dari Stage 7 ke Vikey

Seluruh panggilan AI eksternal memakai satu endpoint Vikey. Input MP4 diproses di komputer sendiri: FFmpeg mengekstrak frame dan filter Whisper menghasilkan transkrip SRT bertimestamp. Aplikasi mengirim frame dan draf SRT dalam satu request Vikey.

## Menjalankan di instalasi yang sudah mempunyai data

1. Tutup server Next.js. Simpan salinan folder `data/` dan `storage/` lama di tempat aman.
2. Ekstrak ZIP baru ke folder baru, lalu salin `data/` dan `storage/` lama ke folder tersebut. Arsip tidak menyertakan database atau media pribadi.
3. Simpan model Whisper multibahasa di `local-models/ggml-base.bin`. File ini tidak ada dalam ZIP; gunakan model `base`, bukan `base.en`.
4. Buat `.env.local` dari `.env.example` dan isi `VIKEY_API_KEY`. Jangan memasukkan key di source. Untuk instalasi yang sudah memiliki `.env.local`, perbarui variabel Google lama ke variabel Vikey sebagaimana contoh env.
5. Jalankan `setup-windows.bat` dan `start-local.bat`; jalankan Quick Scan pada satu video yang ada dialognya. Periksa transkrip, analisis visual, jumlah token, serta saldo aktual di dashboard Vikey.

`VIKEY_BASE_URL` harus memakai HTTPS domain resmi Vikey. Harga yang digunakan dalam estimasi USD diatur melalui `VIKEY_INPUT_USD_PER_MILLION` dan `VIKEY_OUTPUT_USD_PER_MILLION`; nilainya default 0 sampai pengguna mengisinya sendiri. Pemakaian `completion_tokens` Vikey sudah mencakup token berpikir; jangan dijumlahkan lagi dengan `reasoning_tokens` dalam estimasi.

## Bukti kompatibilitas dan batasan

Tes pengguna pada Windows berhasil untuk `json_object`, satu gambar produk, serta tiga frame berurutan dalam satu request. Vikey mengembalikan 400 `unsupported_modality` untuk `video_url` MP4 dan `input_audio` WAV. Uji `response_format: json_schema` mengembalikan HTTP 200 tetapi kontennya tidak mengikuti schema. Karena itu aplikasi menuliskan schema di prompt, lalu menolak atau memperbaiki hasil yang tidak lolos validator server.

FFmpeg dengan `--enable-whisper` dan file model lokal wajib ada untuk video yang mempunyai track audio. Jika audio tidak ada, input transkrip kosong. Jika transkripsi gagal, job gagal secara jelas. Suara musik bisa menghasilkan kesalahan transkripsi, jadi editor harus mengecek dialog sebelum digunakan. Sampling 10/24 frame dapat melewatkan adegan yang sangat singkat; model diinstruksikan menyatakan keterbatasan dan tidak mengarang cut, compositing, klaim produk, atau dampak penjualan.

Pembaruan provider dan prompt menaikkan versi prompt analisis menjadi 5.0.0 sehingga cache analisis Google lama tidak dibaca ulang sebagai hasil Vikey. Schema hasil tetap 4.0.0 karena bentuk datanya tidak berubah. SQLite tetap memakai tabel sebelumnya; migrasi database baru tidak dibutuhkan untuk perubahan provider.

## Pemeriksaan

`npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test`, `npm.cmd run build`, dan `npm.cmd run diag:vikey` dapat dijalankan tanpa key. Uji end-to-end yang memakai key dan Whisper Windows harus dijalankan di mesin pengguna. Jangan membawa `.env.local`, `local-models/`, `data/`, atau `storage/` ke berkas yang dibagikan.
