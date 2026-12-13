# Operasional

## Menjalankan

```bash
npm run dev
```

## Menghentikan

Tekan `Ctrl+C` di terminal yang menjalankan website.

## Membersihkan media lama

```bash
npm run cleanup
```

Nilai TTL mengikuti `MEDIA_TTL_HOURS`, default 24 jam. Hasil analisis dan metadata tidak dihapus.

## Backup

1. Hentikan website.
2. Salin `data/tiktok-analyzer.db`.
3. Salin `storage/replication` jika output final perlu dipertahankan.

## Error umum

- `VIKEY_API_KEY belum diisi`: isi `.env.local`, lalu restart.
- `VIKEY_MODEL belum diisi`: masukkan ID model yang tersedia pada akun Vikey.
- `ffmpeg tidak tersedia`: pastikan folder bin FFmpeg ada di Windows PATH.
- `429`: batas Vikey tercapai; periksa saldo serta batas penggunaan API key di dashboard Vikey.
- `Media belum tersedia`: input URL belum memiliki provider media; upload file manual.
- `PDF tampaknya berupa scan`: gunakan PDF dengan text layer/hasil OCR atau pilih Paste teks. OCR tidak dijalankan otomatis.
- `File TXT/MD harus menggunakan encoding UTF-8`: simpan ulang file sebagai UTF-8, lalu upload kembali.
- Normalisasi framework gagal: draft dan source tetap ada di bagian **Lanjutkan draft** untuk retry atau batal.
- Deep Analysis diblokir: batas `MONTHLY_AI_BUDGET_USD` telah tercapai.

## Release checklist

```bash
npm run check
```

Pastikan tidak ada `.env.local`, database, video, atau API key di ZIP yang dibagikan.
