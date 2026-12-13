# KAN-037 - Penyimpanan dan Tampilan Hasil Deep Analysis

## Status

Backlog

## Tujuan

Menyimpan hasil Deep Analysis dan menampilkannya pada halaman detail video tanpa mencampurnya dengan Quick Scan.

## Dependency

- KAN-034
- KAN-035
- KAN-036

## Acceptance Criteria

- Hasil Deep Analysis disimpan di tabel `analyses` dengan `analysis_type` bernilai `deep`.
- Halaman detail menampilkan section Deep Analysis setelah selesai.
- Section memuat hook, storytelling, psikologi audiens, kesesuaian audiens, alasan potensi berhasil/gagal, dan bukti momen bila ada.
- Status gagal Deep Analysis tidak menghapus hasil Quick Scan.
- Cache Deep Analysis memakai video dan versi prompt.

## Test

- Integration test Deep Analysis selesai lalu tampil di detail video.
- Test gagal Deep Analysis tidak merusak Quick Scan.
- Test cache Deep Analysis mencegah panggilan ulang yang tidak perlu.

## Definition of Done

- Acceptance criteria terpenuhi.
- Loading dan error state tersedia.
- Test relevan lulus.
- Tidak ada transkrip penuh diwajibkan atau disimpan tanpa kebutuhan.
