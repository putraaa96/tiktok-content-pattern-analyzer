# KAN-014 - Queue Worker dan Status Polling

## Status

Backlog

## Tujuan

Menjalankan analisis sebagai background job melalui queue dan worker endpoint, sementara UI membaca status terbaru tanpa reload penuh.

## Dependency

- KAN-013

## Acceptance Criteria

- POST `/api/analyses` membuat Quick Scan job dari URL.
- GET `/api/jobs/:id` membaca status job.
- Worker endpoint dapat dipanggil oleh queue/server dengan verifikasi request.
- UI memperbarui status tanpa reload penuh.
- Request panjang tidak ditunggu langsung oleh UI.

## Test

- Integration test pembuatan job dan polling status.
- Test worker menolak request yang tidak valid.
- Test UI memperbarui status dari queued sampai selesai atau gagal.

## Definition of Done

- Acceptance criteria terpenuhi.
- Loading dan error state status tersedia.
- Test relevan lulus.
- Endpoint worker tidak dapat dipakai bebas oleh client tanpa otorisasi.
