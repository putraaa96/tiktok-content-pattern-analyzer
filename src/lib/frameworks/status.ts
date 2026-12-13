import type { DatabaseSync } from "node:sqlite";

export const FRAMEWORK_STATUS_MEANINGS = {
  draft: "Belum tersedia untuk analisis; version dapat masih direview atau menunggu enable.",
  active: "Tersedia untuk dipilih; lebih dari satu framework boleh active pada saat yang sama.",
  disabled: "Disembunyikan dari analisis baru, tetapi tetap dapat dibaca oleh analysis lama melalui version id.",
} as const;

export type FrameworkStatus = keyof typeof FRAMEWORK_STATUS_MEANINGS;

/** Membuat satu framework tersedia tanpa mengubah status framework lain. */
export function enableFramework(database: DatabaseSync, frameworkId: string, updatedAt: string): boolean {
  const result = database.prepare(
    "UPDATE frameworks SET status='active',updated_at=? WHERE id=? AND status<>'active'",
  ).run(updatedAt, frameworkId);
  if (Number(result.changes) > 0) return true;
  return Boolean(database.prepare("SELECT 1 FROM frameworks WHERE id=?").get(frameworkId));
}
