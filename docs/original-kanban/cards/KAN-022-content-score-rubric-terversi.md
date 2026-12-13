# KAN-022 - Content Score Rubric Terversi

## Status

Backlog

## Tujuan

Menerapkan Content Score berbasis AI dengan rubric konsisten, total 100, dan subskor yang tidak memakai jumlah views sebagai dasar.

## Dependency

- KAN-020

## Acceptance Criteria

- Rubric mengikuti bobot PRD: hook 25, kejelasan pesan 20, angle 20, format fit 15, storytelling 10, CTA fit 10.
- Setiap subskor memiliki alasan singkat.
- Total skor dihitung dari subskor.
- Rubric memiliki versi agar perubahan scoring dapat dilacak.
- Views, likes, comments, dan shares tidak dipakai sebagai dasar Content Score.

## Test

- Unit test total skor sama dengan jumlah subskor.
- Schema test memastikan alasan subskor wajib ada.
- Evaluation test memastikan prompt tidak menjadikan views sebagai input Content Score.

## Definition of Done

- Acceptance criteria terpenuhi.
- Rubric dan versi terdokumentasi.
- Test relevan lulus.
- Detail skor dapat menjelaskan dasar penilaian konten.
