# Addendum Rencana Implementasi — Acceptance Windows Tahap 2

Addendum ini menggantikan bagian rencana yang mengandalkan `minItems` atau `maxItems` di response schema Gemini.

## Keputusan kompatibilitas Gemini

- Tidak ada response schema resmi aplikasi yang boleh mengandung `minItems` atau `maxItems`.
- Jumlah item array dipaksa tiga lapis: instruksi eksplisit dalam prompt, normalisasi/validasi Zod di server, lalu targeted repair bila output model salah jumlah.
- Helper Gemini memeriksa schema secara rekursif sebelum request dan gagal lokal jika keyword terlarang ditemukan.
- Unit test wajib gagal bila framework, Analysis v3, atau replication planner schema resmi membawa keyword tersebut.
- `npm run diag:gemini` menguji schema resmi serta tiga varian bisect: `minItems` saja, `maxItems` saja, dan `maxItems` kecil. Kegagalan varian bisect dicatat sebagai diagnostic; schema resmi tanpa array bounds wajib lulus.

## Dampak Tahap 3 — Analysis v3

- Analysis response schema tidak memakai array bounds.
- Prompt menyebut jumlah tepat untuk frameworkAnalysis: satu entri per construct dan urutannya sama.
- Server membangun ulang urutan berdasarkan Framework Contract, menolak reference invalid, dan mendeteksi entri kurang/lebih.
- Targeted repair hanya meminta perbaikan bagian invalid, bukan menganalisis video ulang bila output awal masih dapat diselamatkan.
- Schema Analysis v3 didaftarkan pada `diag:gemini`.

## Dampak Tahap 5 — Replication planner

- Planner response schema tidak memakai array bounds.
- Prompt memaksa tepat `videoCount` variant dan tepat `durationSeconds / 10` segment per variant.
- Server menghitung ulang timeline, jumlah variant/segment, durasi, word count, serta construct references.
- Targeted repair diberikan daftar variant/segment yang kurang, berlebih, atau invalid.
- Batch tetap maksimal 12 segment. Kasus 6 video × 60 detik tetap dibagi menjadi tiga batch, masing-masing dua video/enam segment per video.
- Schema planner didaftarkan pada `diag:gemini` ketika Tahap 5 dibuat.

## Dampak PDF.js Windows

- Seluruh opsi directory URL (`cMapUrl`, `iccUrl`, `standardFontDataUrl`, `wasmUrl`) dibentuk oleh satu helper.
- Backslash Windows dikonversi menjadi `/` dan setiap URL wajib berakhir `/`.
- Test mencakup path gaya Windows dan integrasi `getDocument` dengan PDF text layer.

## Dampak Framework Contract/UI

- `construct.role` hanya berisi fungsi construct.
- Sinonim disimpan terpisah pada `construct.aliases` (opsional dan backward-compatible).
- Setiap construct wajib mempunyai minimal satu `analysisQuestion` dan satu `observableEvidence` pada validator Zod.
- Prompt mengarahkan bagian “indikator keberhasilan/indikator/ciri/tanda” ke `observableEvidence` dan pertanyaan operasional ke `analysisQuestions`.
- Preview menampilkan aliases, analysisQuestions, observableEvidence, requiredInputs, outputFields, seluruh videoAnalysisContract, evidence rules, limitations, dan ambiguities.
- Framework version tanpa `contract_json` tidak selectable. Aksi **Bedah ulang** membuat draft dari content tersimpan, kemudian memakai flow preview/approve yang sama.

## Dampak editor metrik

Field `orders` dan `gmv` ditambahkan ke `VideoMetadataEditor` dan API validation pada Tahap 3, bersamaan dengan toggle “video ini sudah winning menurut data saya”. Nilai kosong tetap `NULL`; toggle boleh aktif tanpa angka dan output dilarang menyebut angka performa yang tidak diberikan.
