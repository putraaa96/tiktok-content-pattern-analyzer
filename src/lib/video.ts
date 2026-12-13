import "server-only";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import type { VideoMetadata } from "@/lib/types";
import { env } from "@/lib/env";
import { ffmpegConcatFileLine } from "@/lib/replication/ffmpeg-paths";

function run(command: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.once("error", (error) => reject(new Error(`${command} tidak tersedia: ${error.message}`)));
    child.once("close", (code) => code === 0 ? resolve({ stdout, stderr }) : reject(new Error(`${command} gagal (${code}): ${stderr.slice(-500)}`)));
  });
}

export async function probeVideo(filePath: string): Promise<VideoMetadata> {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration,format_name,size", "-show_entries", "stream=width,height,r_frame_rate", "-select_streams", "v:0", "-of", "json", filePath]);
  const data = JSON.parse(stdout) as { format?: Record<string, string>; streams?: Array<Record<string, string | number>> };
  const stream = data.streams?.[0] || {};
  const rate = String(stream.r_frame_rate || "0/1").split("/").map(Number);
  return {
    duration: Number(data.format?.duration || 0),
    width: Number(stream.width || 0),
    height: Number(stream.height || 0),
    format: String(data.format?.format_name || path.extname(filePath).slice(1)),
    sizeBytes: Number(data.format?.size || (await fs.stat(filePath)).size),
    fps: rate[1] ? rate[0] / rate[1] : 0
  };
}

export async function extractEvidenceFrames(filePath: string, duration: number): Promise<Array<{ path: string; timestamp: number }>> {
  await fs.mkdir(path.join(env.storageRoot, "frames"), { recursive: true });
  const count = Math.min(12, Math.max(4, Math.ceil(duration / 5)));
  const interval = Math.max(1, duration / count);
  const results: Array<{ path: string; timestamp: number }> = [];
  for (let index = 0; index < count; index += 1) {
    const timestamp = Math.min(Math.max(0, duration - 0.1), index * interval);
    const destination = path.join(env.storageRoot, "frames", `${path.basename(filePath)}-${index}.jpg`);
    await run("ffmpeg", ["-y", "-ss", timestamp.toFixed(2), "-i", filePath, "-frames:v", "1", "-vf", "scale='min(720,iw)':-2", "-q:v", "3", destination]);
    results.push({ path: destination, timestamp });
  }
  return results;
}

export async function concatSegments(files: string[], outputPath: string): Promise<void> {
  const listPath = `${outputPath}.txt`;
  const contents = files.map(ffmpegConcatFileLine).join("\n");
  await fs.writeFile(listPath, contents);
  try {
    await run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", listPath, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-movflags", "+faststart", outputPath]);
  } finally {
    await fs.unlink(listPath).catch(() => undefined);
  }
}

export async function checkFfmpeg(): Promise<boolean> {
  try {
    await run("ffmpeg", ["-version"]);
    await run("ffprobe", ["-version"]);
    return true;
  } catch {
    return false;
  }
}
