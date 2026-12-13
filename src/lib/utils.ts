import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";

export function id(prefix = ""): string {
  return `${prefix}${randomUUID()}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function safeJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatTime(seconds: number): string {
  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${min}:${sec}`;
}

export function canonicalizeTikTokUrl(input: string): string {
  const url = new URL(input.trim());
  if (!["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"].includes(url.hostname.toLowerCase())) {
    throw new Error("URL harus berasal dari domain TikTok");
  }
  url.hash = "";
  url.search = "";
  url.hostname = url.hostname.toLowerCase();
  return url.toString().replace(/\/$/, "");
}

export async function sha256File(filePath: string): Promise<string> {
  const hash = createHash("sha256");
  const stream = createReadStream(filePath);
  for await (const chunk of stream) hash.update(chunk as Buffer);
  return hash.digest("hex");
}

export function sanitizeFilename(name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
  return safe.slice(0, 120) || "video.mp4";
}

export function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui";
  return message
    .replace(/AIza[\w-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/Bearer\s+[\w.-]+/gi, "Bearer [REDACTED]")
    .slice(0, 500);
}
