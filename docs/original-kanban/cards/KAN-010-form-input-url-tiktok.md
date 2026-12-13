# KAN-010 - Form Input URL TikTok

## Status

Backlog

## Tujuan

Menyediakan form privat untuk memasukkan satu URL video TikTok publik per analisis.

## Dependency

- KAN-009

## Acceptance Criteria

- Form menerima satu URL pada satu waktu.
- Tombol analisis memiliki loading state.
- Submit berulang tidak membuat job ganda.
- Pesan validasi awal tersedia untuk input kosong atau format jelas salah.
- UI berbahasa Indonesia dan responsif untuk desktop serta mobile.

## Test

- Component test untuk input kosong, input terisi, loading, dan double submit.
- Integration test memastikan hanya satu request dibuat untuk klik berulang.

## Definition of Done

- Acceptance criteria terpenuhi.
- Loading dan error state tersedia.
- Test relevan lulus.
- Form belum menjalankan Deep Analysis otomatis.
