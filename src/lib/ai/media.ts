import "server-only";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";
import { ffmpegFilterPath, sampleTimestamps } from "@/lib/ai/media-paths";

export interface EvidenceFrame { filePath: string; timestamp: number }
export interface LocalMediaEvidence { frames: EvidenceFrame[]; transcript: string; cleanup(): Promise<void> }

async function command(binary: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { windowsHide: true, cwd: process.cwd() });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), 240_000);
    child.stdout.on("data", (value: Buffer) => { stdout += value.toString(); if (stdout.length > 64_000) child.kill(); });
    child.stderr.on("data", (value: Buffer) => { stderr = (stderr + value.toString()).slice(-4_000); });
    child.once("error", (error) => { clearTimeout(timer); reject(new Error(`${binary} tidak tersedia: ${error.message}`)); });
    child.once("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else reject(new Error(`${binary} gagal (${code}): ${stderr.slice(-700)}`));
    });
  });
}

export async function prepareLocalMedia(input: { filePath: string; durationSeconds: number; mode: "quick" | "deep" }): Promise<LocalMediaEvidence> {
  const token = randomUUID();
  const created: string[] = [];
  const frames: EvidenceFrame[] = [];
  await fs.mkdir(path.join(env.storageRoot, "frames"), { recursive: true });
  await fs.mkdir(path.join(env.storageRoot, "audio"), { recursive: true });
  const cleanup = async () => { await Promise.all(created.map((item) => fs.unlink(item).catch(() => undefined))); };
  try {
    let duration = input.durationSeconds;
    if (!Number.isFinite(duration) || duration <= 0) {
      const metadata = JSON.parse(await command("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "json", input.filePath])) as { format?: { duration?: string } };
      duration = Number(metadata.format?.duration);
    }
    for (const [index, timestamp] of sampleTimestamps(duration, input.mode).entries()) {
      const filePath = path.join(env.storageRoot, "frames", `${token}-${index}.jpg`);
      created.push(filePath);
      await command("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", String(timestamp), "-i", input.filePath, "-frames:v", "1", "-vf", "scale=640:-2", "-q:v", "5", filePath]);
      frames.push({ filePath, timestamp });
    }

    const audioStreams = await command("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", input.filePath]);
    if (!audioStreams.trim()) return { frames, transcript: "", cleanup };
    const model = path.resolve(process.cwd(), env.whisperModelPath);
    await fs.access(model).catch(() => { throw new Error("Model Whisper tidak ditemukan. Letakkan ggml-base.bin di local-models/ atau atur WHISPER_MODEL_PATH."); });
    const output = path.join(env.storageRoot, "audio", `${token}.srt`);
    created.push(output);
    const options = [
      `model=${ffmpegFilterPath(model)}`, "language=id", "queue=10", "use_gpu=false",
      `destination=${ffmpegFilterPath(output)}`, "format=srt",
    ];
    if (env.whisperVadModelPath) {
      const vad = path.resolve(process.cwd(), env.whisperVadModelPath);
      await fs.access(vad);
      options.push(`vad_model=${ffmpegFilterPath(vad)}`);
    }
    await command("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", input.filePath, "-vn", "-af", `whisper=${options.join(":")}`, "-f", "null", process.platform === "win32" ? "NUL" : "/dev/null"]);
    const transcript = await fs.readFile(output, "utf8").catch(() => "");
    if (transcript.length > 24_000) throw new Error("Transkrip terlalu panjang untuk dianalisis utuh");
    return { frames, transcript, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
