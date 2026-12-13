# KAN-019 - Schema Prompt dan Versioning Quick Scan

## Status

Backlog

## Tujuan

Mendefinisikan JSON schema, prompt, rubric, dan version number untuk output Quick Scan agar hasil analisis konsisten dan dapat dibandingkan.

## Dependency

- KAN-018

## Acceptance Criteria

- Quick Scan output mengikuti JSON schema terversi.
- Prompt Quick Scan memiliki versi.
- Schema mencakup funnel, hook, format, angle, CTA, ringkasan isi, alasan performa, Content Score, Public Performance Score, confidence, tag AI, dan bukti ringkas.
- Output invalid boleh diperbaiki atau diulang maksimal satu kali.
- Prompt tidak meminta klaim metrik privat sebagai data aktual.

## Test

- Unit test validasi schema untuk payload valid dan invalid.
- Snapshot test contoh output sesuai Lampiran A PRD.
- Test retry output invalid maksimal satu kali.

## Definition of Done

- Acceptance criteria terpenuhi.
- Schema dan prompt versioning terdokumentasi.
- Test relevan lulus.
- Output tidak memuat retention, completion, saves, click, GMV, atau revenue sebagai data aktual.
