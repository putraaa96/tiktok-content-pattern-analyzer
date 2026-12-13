# KAN-018 - AI Provider Adapter dan Routing Model

## Status

Backlog

## Tujuan

Membuat adapter AI agar Quick Scan dan Deep Analysis dapat memakai provider/model berbeda melalui konfigurasi tanpa mengunci domain logic ke satu provider.

## Dependency

- KAN-006

## Acceptance Criteria

- Ada interface AI provider untuk Quick Scan dan Deep Analysis.
- Provider dan model dipilih melalui konfigurasi seperti `QUICK_MODEL` dan `DEEP_MODEL`.
- Domain logic tidak bergantung langsung pada SDK provider tertentu.
- Adapter mencatat model, latency, token usage, dan estimasi biaya bila tersedia.
- Error provider dipetakan ke error aman untuk UI.

## Test

- Unit test routing model berdasarkan konfigurasi.
- Contract test adapter dengan mock provider.
- Test error provider tidak membocorkan secret atau payload sensitif.

## Definition of Done

- Acceptance criteria terpenuhi.
- Adapter dapat diganti tanpa migrasi data.
- Test relevan lulus.
- Dokumentasi cara mengganti provider/model tersedia.
