import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { env } from "@/lib/env";
import { id, sanitizeFilename } from "@/lib/utils";
import { detectProductImageMime } from "@/lib/replication/product-image";

const allowedVideoTypes = new Set(["video/mp4", "video/quicktime", "video/webm", "video/x-matroska"]);
const productImageExtensions: Record<string,string> = {"image/png":"png","image/jpeg":"jpg","image/webp":"webp"};

export async function ensureStorage(): Promise<void> {
  await Promise.all(["uploads", "frames", "audio", "replication", "exports", "frameworks"].map((folder) =>
    fs.mkdir(path.join(/* turbopackIgnore: true */ env.storageRoot, folder), { recursive: true })
  ));
}

export async function saveUploadedVideo(file: File): Promise<{ path: string; mimeType: string; originalName: string }> {
  if (!allowedVideoTypes.has(file.type)) throw new Error("Format video harus MP4, MOV, WebM, atau MKV");
  if (file.size <= 0) throw new Error("File video kosong");
  if (file.size > env.maxUploadMb * 1024 * 1024) throw new Error(`Ukuran video maksimal ${env.maxUploadMb} MB`);
  await ensureStorage();
  const filename = `${id()}-${sanitizeFilename(file.name)}`;
  const destination = path.join(env.storageRoot, "uploads", filename);
  await fs.writeFile(destination, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
  return { path: destination, mimeType: file.type, originalName: file.name };
}

export async function downloadVideo(url: string): Promise<{ path: string; mimeType: string; originalName: string }> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") throw new Error("Media provider harus mengembalikan URL HTTPS");
  const response = await fetch(parsed, { redirect: "follow", signal: AbortSignal.timeout(240_000) });
  if (!response.ok || !response.body) throw new Error(`Media video gagal diunduh (${response.status})`);
  const contentLength = Number(response.headers.get("content-length") || 0);
  if (contentLength > env.maxUploadMb * 1024 * 1024) throw new Error(`Ukuran video maksimal ${env.maxUploadMb} MB`);
  const mimeType = (response.headers.get("content-type") || "video/mp4").split(";", 1)[0].toLowerCase();
  if (!allowedVideoTypes.has(mimeType)) throw new Error("Provider tidak mengembalikan format video yang didukung");
  await ensureStorage();
  const extension = mimeType === "video/quicktime" ? "mov" : mimeType === "video/webm" ? "webm" : mimeType === "video/x-matroska" ? "mkv" : "mp4";
  const destination = path.join(env.storageRoot, "uploads", `${id()}-tiktok.${extension}`);
  const file = await fs.open(destination, "wx");
  try {
    let size = 0;
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > env.maxUploadMb * 1024 * 1024) throw new Error(`Ukuran video maksimal ${env.maxUploadMb} MB`);
      await file.write(value);
    }
    if (size <= 0) throw new Error("Provider mengembalikan video kosong");
  } catch (error) {
    await file.close();
    await removeFileQuietly(destination);
    throw error;
  }
  await file.close();
  return { path: destination, mimeType, originalName: `tiktok.${extension}` };
}

export async function saveFrameworkSource(file: File): Promise<string> {
  await ensureStorage();
  const destination = path.join(env.storageRoot, "frameworks", `${id()}-${sanitizeFilename(file.name)}`);
  await fs.writeFile(destination, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
  return destination;
}

export async function saveProductImage(projectId:string,file:File):Promise<{path:string;mimeType:string;sha256:string}>{
  if(!/^[a-zA-Z0-9_-]+$/.test(projectId))throw new Error("ID project replikasi tidak valid");
  if(file.size<=0)throw new Error("Gambar produk kosong");
  if(file.size>10*1024*1024)throw new Error("Ukuran gambar produk maksimal 10 MB");
  const buffer=Buffer.from(await file.arrayBuffer()); const detected=detectProductImageMime(buffer);
  if(!detected||!productImageExtensions[detected])throw new Error("Gambar produk harus PNG, JPG, atau WebP yang valid");
  if(file.type&&file.type!==detected&&!(file.type==="image/jpg"&&detected==="image/jpeg"))throw new Error("Tipe gambar produk tidak sesuai isi file");
  await ensureStorage(); const directory=path.join(env.storageRoot,"replication",projectId); await fs.mkdir(directory,{recursive:true});
  const destination=path.join(directory,`product-reference.${productImageExtensions[detected]}`);
  await fs.writeFile(destination,buffer,{flag:"wx"});
  return {path:destination,mimeType:detected,sha256:createHash("sha256").update(buffer).digest("hex")};
}

export async function removeFileQuietly(filePath: string | null | undefined): Promise<void> {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export async function cleanupExpiredMedia(): Promise<{ removed: number }> {
  await ensureStorage();
  const cutoff = Date.now() - env.mediaTtlHours * 60 * 60 * 1000;
  let removed = 0;
  for (const folder of ["uploads", "frames", "audio"]) {
    const directory = path.join(/* turbopackIgnore: true */ env.storageRoot, folder);
    for (const entry of await fs.readdir(/* turbopackIgnore: true */ directory, { withFileTypes: true })) {
      if (!entry.isFile() || entry.name === ".gitkeep") continue;
      const filePath = path.join(/* turbopackIgnore: true */ directory, entry.name);
      const stats = await fs.stat(/* turbopackIgnore: true */ filePath);
      if (stats.mtimeMs < cutoff) {
        await fs.unlink(filePath);
        removed += 1;
      }
    }
  }
  return { removed };
}
