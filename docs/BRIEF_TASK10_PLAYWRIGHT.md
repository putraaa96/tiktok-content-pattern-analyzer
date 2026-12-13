# Brief eksekusi: Task 10 — Playwright smoke test

Simpan file ini di `docs/PROMPT_UNTUK_ANTIGRAVITY.md` pada project (timpa yang lama).
Agent membaca file ini langsung dari folder project. File di `context/` dalam paket ini
HANYA referensi untuk kamu (manusia) — jangan disalin ke dalam project, karena isinya
duplikat dari source project yang sudah ada.

## 0. Status project saat ini (PENTING, baca sebelum mulai)

- **Task 10 (Playwright) BELUM PERNAH DIKERJAKAN.** Tidak ada `playwright.config.ts`,
  tidak ada folder `tests/e2e/`, dan `@playwright/test` belum ada di `devDependencies`.
  Jadi kerjakan dari nol sesuai bagian 4, JANGAN asumsikan ada progress sebelumnya.
- Task 1–9 (audit tombol `busy`/`try-catch`) di project ini **juga belum dikerjakan**.
  Itu di luar cakupan brief ini — JANGAN disentuh, JANGAN diperbaiki sekalian, walau
  kamu melihat pola `fetch` tanpa `try/catch` di beberapa komponen saat membaca kode.
  Itu akan dikerjakan terpisah nanti.
- Sudah dicek dan dikonfirmasi (jangan cek ulang, supaya hemat waktu):
  - Semua 11 halaman yang dituju test (lihat daftar di bagian 4) sudah punya elemen
    `<h1>` yang terlihat. Test tidak akan gagal karena elemen ini hilang.
  - Nama env var database yang benar adalah `DATABASE_PATH` (dibaca di `src/lib/env.ts`,
    fallback ke `./data/tiktok-analyzer.db` kalau tidak di-set).
  - `.gitignore` SUDAH punya pattern `data/*.db` dan `data/*.db-*` yang otomatis meng-cover
    `data/e2e-test.db*`. **Tidak perlu menambah baris baru ke `.gitignore`.**
  - Script `"test"` di `package.json` memakai Node native test runner dengan glob
    `tests/*.test.ts` (TIDAK rekursif). Artinya file di `tests/e2e/*.spec.ts` TIDAK akan
    ikut terjalankan oleh `npm test` — aman, tidak akan bentrok dengan test unit yang ada.
  - Struktur sidebar (`src/components/sidebar.tsx`) memakai `aria-current="page"` pada
    `<Link>` yang aktif, dengan logic: exact match untuk `/`, dan `pathname.startsWith(href + "/")`
    untuk selain itu. Ini sudah benar dan sesuai kebutuhan test, tidak perlu diubah.

## 1. Konteks
- Project: Next.js 16 + React 19 + Tailwind 4, database SQLite bawaan Node 24, tanpa library UI.
- Desain sudah selesai dan JANGAN diubah: `src/app/globals.css` berisi token warna dan semua class
  (`.button`, `.card`, `.error`, `.badge`, dll). Jangan menambah warna, gradient, shadow, atau
  library UI baru.
- Node harus versi 24 (cek dengan `node -v`).
- Di PowerShell Windows, kalau muncul error "running scripts is disabled", ganti `npm` dengan
  `npm.cmd` dan `npx` dengan `npx.cmd`.

## 2. File terlarang (jangan diubah sama sekali)
- `src/app/globals.css`, `src/components/sidebar.tsx`
- `src/lib/**` (db, replication, assets, analysis, ai, frameworks)
- `src/app/api/**` dan semua `route.ts`
- `tests/*.test.ts` yang sudah ada (boleh menambah file baru khusus di `tests/e2e/`)
- `.env.local`, `data/`, `storage/`, `local-models/` (jangan dibaca isinya, jangan di-commit,
  jangan dicetak ke laporan)
- `package.json` KECUALI untuk menambah `devDependencies` Playwright dan (opsional) satu script
  baru `"test:e2e": "playwright test"` — jangan ubah field lain.

Kalau tugas terasa membutuhkan mengubah file terlarang: BERHENTI dan tanya, jangan improvisasi.

## 3. Aturan kerja (wajib)
1. Baca dulu file yang akan dibuat/diubah sampai habis kalau itu file yang sudah ada.
2. Setelah SEMUA langkah di bagian 4 selesai, jalankan dan tempelkan output apa adanya
   (jangan diringkas):
   ```
   npx tsc --noEmit
   npm run lint
   npm test
   npx playwright test
   ```
   `npm test` TIDAK akan mencakup test Playwright (lihat bagian 0), jadi WAJIB sertakan
   juga output `npx playwright test` secara terpisah di laporan.
3. Commit git dengan pesan `test(e2e): add playwright smoke test`. Satu commit untuk seluruh
   Task 10 (bukan per file), karena semua file di bagian 4 memang baru dan saling bergantung.
4. Jangan bilang "sudah selesai" tanpa output keempat perintah di atas. Kalau ada yang merah,
   perbaiki dulu.
5. Setelah selesai, berhenti dan laporkan dengan format bagian 5. Jangan mengerjakan task lain.

## 4. Langkah kerja Task 10

### 4.1 Install
```
npm i -D @playwright/test
npx playwright install chromium
```

### 4.2 Buat `playwright.config.ts` di root project
- `webServer`: `{ command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true }`
- Set env `DATABASE_PATH` ke file sementara, misalnya `./data/e2e-test.db`, supaya data asli
  TIDAK tersentuh. (Tidak perlu menyentuh `.gitignore`, sudah otomatis ter-cover — lihat bagian 0.)
- `testDir` mengarah ke `tests/e2e`.

### 4.3 Buat `tests/e2e/smoke.spec.ts`
Untuk SETIAP link sidebar berikut (daftar final, sudah diverifikasi dari
`src/components/sidebar.tsx`, urutan sesuai grup):
```
/            Dashboard
/analyze     Analisis Baru
/bulk        Bulk URL
/library     Library
/collections Collection
/compare     Perbandingan
/patterns    Pattern
/frameworks  Framework
/assets      Library Aset
/replication Replication
/settings    Pengaturan
```
Untuk tiap halaman:
- Buka halaman lewat KLIK link sidebar yang sesuai (bukan `page.goto` langsung), supaya navigasi
  client-side ikut teruji.
- Assert ada `h1` yang `toBeVisible()`.
- Assert TIDAK ada `console.error` atau `pageerror` selama halaman itu terbuka (pasang listener
  sebelum klik, gagalkan test kalau ada event yang tertangkap).
- Assert link sidebar untuk halaman itu punya `aria-current="page"` setelah navigasi.

### 4.4 Interaksi tambahan yang aman diklik (boleh ditambahkan ke smoke.spec.ts atau file terpisah)
- Tab Talent/Produk di halaman `/assets`.
- Tombol "Copy JSON" (kalau ada di halaman yang dites).
- Accordion (`<summary>` elements) — klik untuk expand, assert konten muncul.

### 4.5 DILARANG mengeklik tombol yang mengubah data
Teks tombol yang mengandung salah satu dari: Arsipkan, Hapus, Buat, Simpan, Mulai, Finalisasi,
Upload, Unduh, Analisis, Refresh, Cleanup — untuk tombol-tombol ini JANGAN panggil `.click()`.
Sebagai gantinya, gunakan assertion read-only saja:
```ts
const btn = page.getByRole("button", { name: /Simpan/i });
await expect(btn).toBeVisible();
await expect(btn).toHaveAttribute("type", /^(button|submit)$/);
// Assert tidak disabled TANPA alasan yang jelas (misal disabled karena form kosong itu wajar,
// jangan digagalkan hanya karena disabled — cek dulu triggernya kalau ragu, tanya jangan tebak).
```

## 5. Format laporan setelah Task 10 selesai
```
Task: 10 — Playwright smoke test
File yang dibuat/diubah: <daftar, harus hanya yang diizinkan: playwright.config.ts,
  tests/e2e/smoke.spec.ts, package.json (devDependencies + script saja)>
Ringkasan: <maks 3 kalimat>
Output npx tsc --noEmit:     <tempel>
Output npm run lint:          <tempel>
Output npm test:              <tempel>
Output npx playwright test:   <tempel>
Commit: <hash dan pesan>
Hal yang tidak pasti: <jika ada, kalau tidak ada tulis "tidak ada">
```

## 6. JANGAN dikerjakan (di luar cakupan brief ini)
- Task 1–9 (audit tombol `busy`/`try-catch`), meskipun kelihatan belum beres saat kamu baca kode.
- Script otomatis ke Google Flow, wizard replikasi, normalisasi klip Flow, perubahan planner/prompt AI.
- Perombakan `src/app/analyses/[id]/page.tsx`.
- Menambah fitur, halaman, atau dependensi di luar yang tertulis di bagian 4.
