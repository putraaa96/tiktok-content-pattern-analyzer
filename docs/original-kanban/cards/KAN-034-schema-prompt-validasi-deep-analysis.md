# KAN-034 - Schema Prompt dan Validasi Deep Analysis

## Status

Backlog

## Tujuan

Mendefinisikan prompt dan JSON schema Deep Analysis untuk membedah hook, storytelling, psikologi audiens, dan alasan potensi berhasil atau gagal.

## Dependency

- KAN-018
- KAN-033

## Acceptance Criteria

- Deep Analysis output mengikuti JSON schema terversi.
- Hasil minimal mencakup kekuatan dan kelemahan hook, struktur storytelling, trigger psikologis, kesesuaian pesan dengan audiens, alasan potensi berhasil, alasan potensi gagal, dan bukti momen/timestamp bila dapat diidentifikasi.
- Deep Analysis tidak wajib menghasilkan transkrip penuh, scene-by-scene timeline, atau ide remake.
- Output invalid boleh diperbaiki atau diulang maksimal satu kali.
- Prompt tidak meminta klaim data privat.

## Test

- Unit test validasi schema Deep Analysis.
- Snapshot test fixture hasil Deep Analysis.
- Test retry output invalid maksimal satu kali.

## Definition of Done

- Acceptance criteria terpenuhi.
- Schema dan prompt versioning terdokumentasi.
- Test relevan lulus.
- Output tidak mengklaim retention, save, click, GMV, atau revenue aktual.
