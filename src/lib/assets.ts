import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { env } from "@/lib/env";
import { id } from "@/lib/utils";
import { detectProductImageMime } from "@/lib/replication/product-image";
import { assetRepo, type AssetKind, type AssetRow } from "@/lib/db/repositories";

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const MAX_ASSET_BYTES = 10 * 1024 * 1024;

export function parseAssetKind(value: unknown): AssetKind {
  if (value === "talent" || value === "product") return value;
  throw new Error("Jenis aset harus talent atau product");
}

export function cleanAssetName(value: unknown): string {
  const name = String(value ?? "").replace(/\s+/g, " ").trim();
  if (name.length < 1 || name.length > 80) throw new Error("Nama aset wajib diisi, maksimal 80 karakter");
  return name;
}

export async function createAsset(kind: AssetKind, name: string, file: File): Promise<AssetRow> {
  if (file.size <= 0) throw new Error("File kosong");
  if (file.size > MAX_ASSET_BYTES) throw new Error("Ukuran gambar maksimal 10 MB");
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = detectProductImageMime(buffer);
  if (!mime || !EXT[mime]) throw new Error("Gambar harus PNG, JPG, atau WebP yang valid");
  const assetId = id("ast_");
  const directory = path.join(env.storageRoot, "assets", kind);
  await fs.mkdir(directory, { recursive: true });
  const filePath = path.join(directory, `${assetId}.${EXT[mime]}`);
  await fs.writeFile(filePath, buffer, { flag: "wx" });
  try {
    assetRepo.create({ id: assetId, kind, name, filePath, mimeType: mime, sizeBytes: buffer.length, sha256: createHash("sha256").update(buffer).digest("hex") });
  } catch (error) {
    await fs.unlink(filePath).catch(() => undefined);
    throw error;
  }
  return assetRepo.get(assetId)!;
}

export function publicAsset(row: AssetRow) {
  return { id: row.id, kind: row.kind, name: row.name, mime_type: row.mime_type, size_bytes: row.size_bytes, sha256: row.sha256, archived_at: row.archived_at, created_at: row.created_at };
}
