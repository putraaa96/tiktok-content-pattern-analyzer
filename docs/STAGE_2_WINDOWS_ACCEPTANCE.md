# Acceptance Windows dan Patch Kompatibilitas Tahap 2

## Hasil uji nyata pengguna

- Windows 10.0.26200, Node.js 24.21.0, npm 11.19.0, Next.js 16.3.5 Turbopack x64.
- Baca dan preview PDF lulus setelah seluruh directory URL PDF.js memakai trailing slash `/`.
- Gemini `gemini-3.5-flash-lite` menolak schema ketika array `constructs` mempunyai `minItems` atau `maxItems`.
- Bisect pengguna mengonfirmasi enum, properti bernama `type`, temperature, maxOutputTokens, dan responseJsonSchema dapat dipakai.
- Setelah array bounds dihapus, Framework Contract AIDA tampil dengan empat construct berurutan, relationship `precedes`, source pages 1–2, evidence rules, dan limitations; contract berhasil disimpan.

## Patch resmi

- Response schema Framework Contract tidak lagi membawa `minItems/maxItems`.
- Guard rekursif diterapkan pada generic Gemini JSON client.
- Zod tetap memaksa 1–30 construct; prompt menyebut batas secara eksplisit.
- `role` dijelaskan sebagai fungsi; sinonim dipindahkan ke `aliases`.
- `analysisQuestions` dan `observableEvidence` wajib non-kosong pada contract baru.
- PDF.js memakai helper URL untuk `cmaps`, `iccs`, `standard_fonts`, dan `wasm`, seluruhnya forward slash dan trailing `/`.
- `npm run diag:gemini` tersedia untuk uji live dan `--dry-run` untuk validasi lokal.
- Preview contract menampilkan seluruh detail yang sebelumnya tersembunyi.
- Framework legacy tanpa contract tidak selectable dan mempunyai flow **Bedah ulang**.

## Catatan AIDA

Database Windows pengguna tidak tersedia di workspace implementasi ini, sehingga isi array contract AIDA yang sudah tersimpan tidak dibaca langsung. Patch mengubah masalah tersebut menjadi invariant yang dapat diuji: contract baru ditolak server bila `analysisQuestions` atau `observableEvidence` kosong. Preview baru menampilkan keduanya sehingga hasil AIDA lama dapat diverifikasi langsung; gunakan **Bedah ulang** bila versi yang tersimpan belum lengkap.
