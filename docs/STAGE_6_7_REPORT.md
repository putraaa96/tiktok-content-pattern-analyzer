# Laporan Stage 6–7

## Hasil

Stage 6 menghubungkan plan AI ke workflow produksi: setiap prompt segmen sekarang mempunyai upload/re-upload hasil Flow yang terikat pada `projectId`, `variantId`, dan `segmentId`. Server menolak file kosong, terlalu besar, ekstensi/MIME tidak cocok, durasi di luar toleransi ±0,75 detik, resolusi selain target project (default 1080×1920), atau format di luar MP4/MOV/WebM/MKV. FFprobe menjadi sumber metadata; status segmen, variant, dan project diperbarui dari hasil validasi. Re-upload menghapus clip lama dan membatalkan output variant lama agar video kedaluwarsa tidak dapat diunduh.

Stage 7 menambahkan finalisasi terpisah untuk setiap variant. Server mengurutkan clip berdasarkan `segment_order`, menolak celah/duplikat/status non-valid, memeriksa ulang seluruh file dengan FFprobe, lalu menggabungkan dengan FFmpeg. Output gabungan diverifikasi lagi untuk durasi, resolusi, dan format sebelum ditandai `completed`. Setiap variant mempunyai tombol finalisasi, retry setelah gagal, dan download MP4 sendiri. Status project dihitung dari semua variant: `uploading`, `ready`, `rendering`, `failed`, atau `completed`. Workflow replikasi manual lama tetap memakai route dan tabelnya sendiri.

Tidak ada dependency atau schema Gemini baru, dan schema database tetap v4 sehingga tidak diperlukan migrasi tambahan. Gate Stage 6: lint, typecheck, 51/51 test, build lulus. Gate Stage 7: lint, typecheck, 54/54 test, build lulus; diagnostic Gemini dry-run untuk framework/analysis/planner/planner-image lulus; smoke test FFmpeg nyata berhasil menggabungkan dua clip terurut dan hasilnya terbaca FFprobe.

## Tes manual Stage 6 di Windows (maks. 10)

1. Backup folder `data` dan `storage/replication`, ekstrak ZIP ke project, lalu jalankan `npm.cmd install` dan `npm.cmd run dev`.
2. Buka project AI replication yang sudah mempunyai plan; pastikan setiap segmen menampilkan tombol **Upload / ganti hasil Flow**.
3. Upload clip Flow yang benar: durasi sesuai target, MP4, dan 1080×1920. Pastikan status menjadi `valid` dan metadata aktual tampil.
4. Upload clip dengan durasi salah atau 720×1280. Pastikan ditandai `invalid` dengan alasan spesifik dan variant belum dapat difinalisasi.
5. Ganti clip invalid dengan clip valid. Pastikan hitungan segmen valid bertambah dan file lama tidak lagi dipakai.
6. Upload segmen tidak berurutan. Pastikan tetap tersimpan pada kartu segmen yang benar; urutan final mengikuti nomor segmen, bukan waktu upload.
7. Periksa project manual lama: upload segmen manual harus tetap bekerja seperti sebelumnya.

## Tes manual Stage 7 di Windows (maks. 10)

1. Setelah seluruh segmen satu variant valid, klik **Validasi dan gabungkan variant**.
2. Pastikan status berubah menjadi `rendering`, lalu `completed`; tombol **Unduh video Variant** muncul.
3. Unduh dan putar MP4. Pastikan urutan scene sesuai Segmen 1, 2, 3, dan seterusnya; resolusi 1080×1920 serta durasi total sesuai plan.
4. Selesaikan seluruh variant. Status project harus menjadi `completed` dan halaman daftar menampilkan semua variant final.
5. Setelah satu variant selesai, re-upload salah satu segmennya. Output lama harus hilang, status kembali `uploading/ready`, lalu dapat difinalisasi ulang.
6. Simulasikan gagal dengan memindahkan salah satu clip melalui File Explorer sebelum finalisasi. UI harus menampilkan error aman; re-upload clip lalu klik **Coba finalisasi lagi**.
7. Jalankan `npm.cmd run check` untuk memastikan lint, typecheck, test termasuk smoke FFmpeg, dan build lulus pada mesin Windows.

## Asumsi

- Satu variant menghasilkan satu MP4 final; tidak dibuat ZIP gabungan seluruh variant agar kegagalan satu video tidak menghambat download video lain.
- Target resolusi mengikuti kolom project dan saat ini default 1080×1920. Output Flow 720×1280 sengaja ditolak, bukan di-upscale diam-diam.
- Finalisasi berjalan sinkron di website lokal. Jangan menutup terminal selama FFmpeg masih `rendering`.
- Clip valid diperiksa ulang sebelum render karena file lokal dapat diubah di luar aplikasi.
- Re-upload setelah finalisasi sengaja membatalkan dan menghapus output lama.
- Stage 6–7 tidak memanggil Gemini, sehingga tidak menambah biaya token atau thinking token.
