import "server-only";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";
import { ensureStorage, downloadVideo } from "@/lib/storage";
import { ConfigurableProviderAdapter } from "@/lib/source-adapter";
import { id } from "@/lib/utils";
import { probeVideo } from "@/lib/video";

export interface AcquiredVideo {
  path: string;
  mimeType: string;
  originalName: string;
}

function mimeFromPath(filePath: string): string {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".mov") return "video/quicktime";
  if (extension === ".webm") return "video/webm";
  if (extension === ".mkv") return "video/x-matroska";
  return "video/mp4";
}

function localYtDlpPath(): string {
  const configured = process.env.YT_DLP_PATH?.trim();
  if (configured) return path.resolve(configured);
  return process.platform === "win32"
    ? path.join(process.cwd(), "local-tools", "yt-dlp.exe")
    : "yt-dlp";
}

async function downloadWithYtDlp(url: string): Promise<AcquiredVideo> {
  await ensureStorage();
  const outputTemplate = path.join(env.storageRoot, "uploads", `${id()}-tiktok.%(ext)s`);
  const binary = localYtDlpPath();
  const args = [
    "--no-playlist", "--no-progress", "--no-warnings",
    "--max-filesize", `${env.maxUploadMb}M`,
    "--merge-output-format", "mp4",
    "--print", "after_move:filepath",
    "-o", outputTemplate,
    url,
  ];
  const filePath = await new Promise<string>((resolve, reject) => {
    const child = spawn(binary, args, { windowsHide: true, cwd: process.cwd() });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), 240_000);
    child.stdout.on("data", (chunk: Buffer) => { stdout += chunk.toString(); });
    child.stderr.on("data", (chunk: Buffer) => { stderr = (stderr + chunk.toString()).slice(-4_000); });
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(new Error(`yt-dlp belum tersedia: ${error.message}`));
    });
    child.once("close", (code) => {
      clearTimeout(timer);
      const result = stdout.trim().split(/\r?\n/).filter(Boolean).at(-1);
      if (code === 0 && result) resolve(path.resolve(result));
      else reject(new Error(`Gagal mengambil video TikTok (${code ?? "unknown"}): ${stderr.slice(-700)}`));
    });
  });
  const stats = await fs.stat(filePath);
  if (stats.size <= 0 || stats.size > env.maxUploadMb * 1024 * 1024) {
    await fs.unlink(filePath).catch(() => undefined);
    throw new Error(`Ukuran video harus antara 1 byte dan ${env.maxUploadMb} MB`);
  }
  const result = { path: filePath, mimeType: mimeFromPath(filePath), originalName: path.basename(filePath) };
  const metadata = await probeVideo(filePath).catch(() => null);
  if (!metadata || metadata.width <= 0 || metadata.height <= 0) {
    await fs.unlink(filePath).catch(() => undefined);
    throw new Error("yt-dlp tidak memperoleh stream video dari TikTok");
  }
  return result;
}

async function downloadWithPublicFallback(url: string): Promise<AcquiredVideo> {
  const body = new URLSearchParams({ url, hd: "1" });
  const response = await fetch(env.tikwmApiBaseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Fallback media TikTok gagal (${response.status})`);
  const payload = await response.json() as { code?: number; msg?: string; data?: { hdplay?: string; play?: string } };
  const mediaUrl = payload.data?.hdplay || payload.data?.play;
  if (payload.code !== 0 || !mediaUrl) throw new Error(payload.msg || "Fallback tidak mengembalikan video");
  return downloadVideo(mediaUrl);
}

export async function acquireTikTokVideo(url: string): Promise<AcquiredVideo> {
  if (env.kalodataApiKey && env.kalodataApiBaseUrl && !env.kalodataApiBaseUrl.startsWith("MASUKKAN_")) {
    try {
      const source = await new ConfigurableProviderAdapter().fetch(url);
      if (source.mediaUrl) return await downloadVideo(source.mediaUrl);
    } catch {
      // Provider eksternal bersifat opsional; URL publik tetap dapat memakai fallback lokal.
    }
  }
  try {
    return await downloadWithYtDlp(url);
  } catch {
    return downloadWithPublicFallback(url);
  }
}
