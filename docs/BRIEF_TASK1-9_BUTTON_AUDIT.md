# Brief eksekusi: Task 1–9 — Audit tombol (busy state & error handling)

Simpan file ini di `docs/BRIEF_TASK1-9_BUTTON_AUDIT.md` pada project.
Agent membaca file ini langsung dari folder project.

## 0. Status project saat ini (PENTING, baca sebelum mulai)

Sudah dicek satu-satu isi kode terkini per 23 Sept, dan hasilnya:

| Task | File | Status sekarang |
|---|---|---|
| 1 | `src/components/deep-analysis-button.tsx` | **Belum dikerjakan.** Tidak ada `try/catch`, hanya cek `!response.ok`. Kalau `fetch` gagal total (network error), `busy` tidak pernah kembali `false`. |
| 2 | `src/components/pattern-refresh.tsx` | **Belum dikerjakan.** Sama seperti Task 1. |
| 3 | `src/components/legacy-framework-normalize-button.tsx` | **Sudah ada `try/catch`**, tapi `setBusy(false)` dipanggil di dalam blok `catch`, BUKAN di `finally`. Cukup pindahkan ke `finally` — jangan tulis ulang seluruh fungsi. |
| 4 | `src/components/upload-analysis-form.tsx` (fungsi `submit`) | **Belum dikerjakan.** Ada `busy` state, tapi tidak ada `try/catch` — kalau `fetch` gagal total (bukan cuma `!response.ok`), `busy` nyangkut `true` selamanya. |
| 5 | `src/components/video-metadata-editor.tsx` | **Belum dikerjakan, dan lebih besar dari task lain.** Komponen ini **BELUM PUNYA state `busy` sama sekali**. Fungsi `saveTags` bahkan tidak punya penanganan error apapun (tidak cek `response.ok`, tidak ada `try/catch`). Fungsi `saveMetrics` sudah cek `!response.ok` tapi tidak ada `try/catch` untuk network error. Perlu ditambah state `busy` baru untuk kedua fungsi. |
| 6 | `src/components/replication-manager.tsx` (3 fungsi: `ReplicationCreateForm.submit`, `SegmentUploader.submit`, `FinalizeReplicationButton.run`) | **Belum dikerjakan** untuk ketiganya. Semua punya `busy` state tapi tidak ada `try/catch`. |
| 7 | `src/components/score-breakdown.tsx` (fungsi `show`) | **Belum dikerjakan.** Tidak ada `try/catch` di sekitar `fetch`. |
| 8 | `src/components/job-watcher.tsx` | **Belum dikerjakan.** Callback di dalam `setInterval` memanggil `fetch` tanpa `try/catch` sama sekali — kalau jaringan putus saat polling, ini jadi unhandled promise rejection. |
| 9 | `src/app/page.tsx` (bagian "Distribusi funnel") | **Belum dikerjakan.** Masih memakai `Number(item.value)*10` untuk lebar bar (bug: 10 video = 100% walau total video lebih dari 10), dan belum ada angka persen di sampingnya. |

Jangan cek ulang status ini dari awal (supaya hemat waktu) — cukup percaya tabel di atas dan
langsung kerjakan sesuai detail per-task di bagian 4.

## 1. Konteks
- Project: Next.js 16 + React 19 + Tailwind 4, database SQLite bawaan Node 24, tanpa library UI.
- Desain sudah selesai dan JANGAN diubah: `src/app/globals.css` berisi token warna dan semua class
  (`.button`, `.card`, `.error`, `.badge`, dll). Pakai class yang ada. Jangan menambah warna,
  gradient, shadow, atau library baru.
- Repo git sudah ada (`git init` sudah dilakukan untuk Task 10). Identitas commit lokal repo ini
  sudah diset: identitas commit lokal sudah diset — tidak perlu di-set ulang.
- Node harus versi 24 (`node -v`). Di PowerShell Windows, kalau muncul error "running scripts is
  disabled", ganti `npm` dengan `npm.cmd` dan `npx` dengan `npx.cmd`.
- Playwright smoke test (Task 10) sudah ada di `tests/e2e/smoke.spec.ts` — JANGAN diubah kecuali
  kalau perubahanmu di Task 1–9 bikin salah satu test itu gagal (kalau itu terjadi, BERHENTI dan
  laporkan, jangan otak-atik test-nya sendiri untuk "menutupi" kegagalan).

## 2. File terlarang (jangan diubah sama sekali)
- `src/app/globals.css`, `src/components/sidebar.tsx`
- `src/lib/**` (db, replication, assets, analysis, ai, frameworks)
- `src/app/api/**` dan semua `route.ts`
- `tests/*.test.ts` dan `tests/e2e/*.spec.ts` yang sudah ada
- `.env.local`, `data/`, `storage/`, `local-models/` (jangan dibaca isinya, jangan di-commit,
  jangan dicetak ke laporan)
- `package.json`, `playwright.config.ts`

Kalau tugas terasa membutuhkan mengubah file terlarang: BERHENTI dan tanya, jangan improvisasi.

## 3. Aturan kerja (wajib)
1. Baca dulu file yang akan diubah sampai habis sebelum mengedit.
2. Ubah seminimal mungkin. Jangan refactor, jangan format ulang, jangan ganti nama variabel di
   luar kebutuhan tugas.
3. Setelah SETIAP tugas jalankan dan tempelkan output apa adanya (jangan diringkas):
   ```
   npx tsc --noEmit
   npm run lint
   npm test
   npx playwright test
   ```
   `npx playwright test` WAJIB disertakan tiap tugas (bukan cuma di akhir), karena perubahan di
   Task 1–9 bisa mempengaruhi test Task 10 yang sudah ada (misalnya kalau teks tombol atau
   struktur berubah tanpa sengaja).
4. Satu tugas = satu commit git dengan pesan `fix(ui): <nama file>`. Jangan menggabung tugas.
5. Jangan bilang "sudah selesai" tanpa output keempat perintah di atas. Kalau ada yang merah,
   perbaiki dulu.
6. Setelah tiap tugas, berhenti dan laporkan dengan format bagian 6. Jangan lanjut ke tugas
   berikutnya sebelum diminta.

## 4. Daftar tugas

### Pola perbaikan standar (dipakai di Task 1, 2, 4, 6, 7)
Masalah: handler `fetch` tanpa `try/catch/finally`. Kalau jaringan gagal atau server mengembalikan
error, state `busy` tidak pernah kembali `false` dan tombol terlihat mati selamanya. Pola yang benar:

```tsx
const [busy, setBusy] = useState(false);
const [error, setError] = useState("");

async function run() {
  setBusy(true);
  setError("");
  try {
    const res = await fetch(URL, OPSI);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Gagal");
    // ...langkah sukses yang SUDAH ADA di file (router.refresh / push / setState) dipertahankan...
  } catch (cause) {
    setError(cause instanceof Error ? cause.message : "Terjadi kesalahan");
  } finally {
    setBusy(false);
  }
}
```
Aturan tambahan: label tombol berubah saat `busy` (mis. "Menyimpan…"), tombol `disabled={busy}`,
dan setiap `<button>` punya `type="button"` atau `type="submit"`. Perilaku sukses yang sudah ada
(navigasi, refresh) TIDAK boleh berubah. Kalau fungsi sukses melakukan `router.push`/`router.refresh`
lalu berpindah halaman, tetap panggil `setBusy(false)` di `finally` — ini aman karena komponen akan
unmount, tapi menjaga konsistensi kalau navigasi gagal/lambat.

### Task 1: `src/components/deep-analysis-button.tsx` (fungsi `run`)
Terapkan pola standar di atas. Perilaku sukses yang harus dipertahankan: `router.push(`/jobs/${data.job.id}`)`.

### Task 2: `src/components/pattern-refresh.tsx`
Terapkan pola standar di atas. Perilaku sukses yang harus dipertahankan: `router.refresh()`.

### Task 3: `src/components/legacy-framework-normalize-button.tsx`
Sudah ada `try/catch`. HANYA pindahkan `setBusy(false)` dari dalam blok `catch` ke blok `finally`
baru yang ditambahkan setelah `catch`. Jangan ubah bagian lain fungsi ini.

### Task 4: `src/components/upload-analysis-form.tsx` (fungsi `submit`)
Terapkan pola standar di atas. Ini upload video sampai 200 MB — pastikan `busy` kembali `false`
saat gagal dalam bentuk apapun (termasuk network error saat upload besar), dan pesan error tetap
terlihat. Perilaku sukses yang harus dipertahankan: navigasi ke halaman job (cek isi file untuk
tahu ini `router.push` ke mana persis).

### Task 5: `src/components/video-metadata-editor.tsx` (fungsi `saveTags` DAN `saveMetrics`)
Ini beda dari task lain — komponen ini BELUM punya state `busy` sama sekali. Tambahkan:
```tsx
const [busy, setBusy] = useState(false);
```
Boleh satu `busy` bersama untuk kedua aksi (`saveTags` dan `saveMetrics`), asalkan tidak ada
tombol yang nyangkut kalau salah satu gagal. Terapkan pola standar (try/catch/finally) untuk
KEDUA fungsi:
- `saveTags` saat ini TIDAK memeriksa `response.ok` sama sekali — tambahkan pemeriksaan itu juga,
  jangan cuma tambah try/catch untuk network error saja.
- `saveMetrics` sudah memeriksa `!response.ok`, tambahkan `try/catch` untuk network error, jaga
  perilaku `form.reset()` dan `router.refresh()` yang sudah ada saat sukses.
- Tombol "Simpan tag" dan tombol submit "Simpan snapshot" masing-masing diberi `disabled={busy}`
  dan label berubah saat busy (mis. "Menyimpan…").

### Task 6: `src/components/replication-manager.tsx`
Tiga fungsi dalam file ini, masing-masing terapkan pola standar secara terpisah (busy state
masing-masing komponen sudah ada, tinggal dibungkus try/catch/finally):
- `ReplicationCreateForm.submit` — perilaku sukses: `router.push(`/replication/${data.id}`)`.
- `SegmentUploader.submit` — perilaku sukses: set `message` dari respons dan `router.refresh()`.
  Catatan: fungsi ini memakai `message`, bukan `error`, untuk state pesan — pertahankan nama
  variabel itu, jangan diganti jadi `error`.
- `FinalizeReplicationButton.run` — perilaku sukses: `router.refresh()`.

### Task 7: `src/components/score-breakdown.tsx` (fungsi `show`)
Terapkan pola standar untuk bagian `fetch` di dalam fungsi `show`. Kalau gagal, tampilkan pesan
lewat state `error` yang sudah ada dengan `className="error small"` (bukan `className="error"`
polos), dan pastikan tidak crash — jangan biarkan `loading` nyangkut di key yang gagal (`setLoading(null)`
harus tetap terpanggil).

### Task 8: `src/components/job-watcher.tsx` (BEDA pola dari task lain)
Komponen ini memanggil `fetch` di dalam `setInterval` tanpa `try/catch`; kalau jaringan putus,
terjadi unhandled rejection. Bungkus isi callback `setInterval` dengan:
```tsx
try {
  const response = await fetch(`/api/jobs/${job.id}`, { cache: "no-store" });
  if (!response.ok) return;
  const next = await response.json() as Job;
  setJob(next);
  if (next.status === "COMPLETED" && next.analysis_id) router.replace(`/analyses/${next.analysis_id}`);
} catch {
  // jaringan gagal sementara, coba lagi pada tick berikutnya — tidak perlu state error baru
}
```
JANGAN menambah state `busy` baru di komponen ini. Perilaku polling, redirect saat COMPLETED,
dan tombol "Buka hasil" tidak berubah.

### Task 9: `src/app/page.tsx` (bagian "Distribusi funnel")
Bug saat ini: lebar bar memakai `Number(item.value)*10` (kalau ada 10+ video di satu tahap funnel,
lebar sudah 100%+ walau itu bukan mayoritas dari total). Ubah jadi persentase dari total:
```tsx
const funnelTotal = stats.funnel.reduce((sum, item) => sum + Number(item.value), 0) || 1;
// lebar bar: `${Math.round((Number(item.value) / funnelTotal) * 100)}%`
```
Tambahkan juga angka persen kecil di samping jumlah yang sudah ditampilkan (`<strong>{Number(item.value)}</strong>`
saat ini) — misal `<strong>{Number(item.value)} ({Math.round((Number(item.value)/funnelTotal)*100)}%)</strong>`.
Tidak ada perubahan lain pada file ini.

## 5. Urutan pengerjaan
Kerjakan berurutan 1 → 9. Setelah tiap task, tunggu konfirmasi lanjut sebelum mulai task
berikutnya (sesuai bagian 3 poin 6).

## 6. Format laporan setelah tiap tugas
```
Task: <nomor dan nama file>
File yang diubah: <daftar, harus hanya yang diizinkan>
Ringkasan perubahan: <maks 3 kalimat>
Output npx tsc --noEmit:    <tempel>
Output npm run lint:         <tempel>
Output npm test:             <tempel>
Output npx playwright test:  <tempel>
Commit: <hash dan pesan>
Hal yang tidak pasti: <jika ada, kalau tidak ada tulis "tidak ada">
```

## 7. JANGAN dikerjakan (menunggu keputusan lain)
- Script otomatis ke Google Flow, wizard replikasi, normalisasi klip Flow, dan perubahan
  planner/prompt AI.
- Perombakan `src/app/analyses/[id]/page.tsx` (file besar, di luar cakupan ini).
- Mengubah `tests/e2e/smoke.spec.ts` (Task 10) kecuali test itu gagal AKIBAT perubahan Task 1–9 —
  kalau itu terjadi, laporkan dulu sebelum mengubah apapun di file test.
- Menambah fitur, halaman, atau dependensi di luar yang tertulis di bagian 4.
