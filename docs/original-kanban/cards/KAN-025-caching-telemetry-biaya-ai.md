# KAN-025 - Caching dan Telemetry Biaya AI

## Status

Backlog

## Tujuan

Mengendalikan biaya dengan cache hasil analisis berdasarkan video dan versi prompt, serta mencatat telemetry token, latency, dan estimasi biaya.

## Dependency

- KAN-018
- KAN-020

## Acceptance Criteria

- Quick Scan dan Deep Analysis dapat memakai cache berdasarkan video serta versi prompt.
- Record analisis menyimpan prompt version, schema version, provider, model, input token, output token, latency, dan estimasi biaya bila tersedia.
- Event minimum terkait AI dicatat: `quick_started`, `quick_completed`, `quick_failed`, `deep_requested`, `deep_completed`, dan `deep_failed`.
- Dashboard internal minimal dapat menghitung jumlah token, estimasi biaya, latency, dan job gagal.
- Cache tidak mengabaikan perubahan prompt/schema version.

## Test

- Unit test cache key berdasarkan video dan prompt version.
- Integration test cache hit tidak memanggil provider ulang.
- Test telemetry tetap tersimpan pada sukses dan gagal.

## Definition of Done

- Acceptance criteria terpenuhi.
- Test relevan lulus.
- Tidak ada secret atau payload sensitif di log.
- Telemetry siap dipakai oleh budget guard.
