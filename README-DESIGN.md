# Update desain UI

Cara pakai: copy folder `src/` ini ke atas folder `src/` di project aslinya (isinya boleh overwrite/merge, tidak ada nama file yang bentrok di luar yang memang diganti).

File baru:
- `src/components/icons.tsx` — ikon SVG pengganti emoji
- `src/components/step-rail.tsx` — indikator progres wizard
- `src/lib/scene-function-labels.ts` — label Indonesia untuk tag fungsi scene

File yang diubah:
- `src/app/globals.css` — token warna/tipografi + semua class styling (baru, sebelumnya belum ada file CSS)
- `src/app/layout.tsx` — load font IBM Plex Sans/Mono via `next/font/google`, import `globals.css`
- `src/app/page.tsx` — struktur UI sama (upload → bedah & brand → review), tapi pakai class dari `globals.css`, step rail, ikon SVG, dan tag warna per fungsi scene

Tidak ada dependency baru yang ditambah — semua pakai CSS biasa, bukan Tailwind, supaya bisa langsung ditempel ke `package.json` yang sudah ada.

Catatan: saat `npm run dev`/`build`, Next akan mengambil font IBM Plex dari Google Fonts — pastikan ada koneksi internet.
