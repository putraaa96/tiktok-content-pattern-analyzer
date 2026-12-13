import path from "node:path";

// FFmpeg filters parse ':' as a separator; absolute Windows paths must become
// project-relative forward-slash paths before being included in filter options.
export function ffmpegFilterPath(filePath: string, cwd = process.cwd(), paths: typeof path = path): string {
  const relative = paths.relative(cwd, paths.resolve(cwd, filePath)).replaceAll("\\", "/");
  if (!relative || relative === ".." || relative.startsWith("../") || paths.isAbsolute(relative) || /[:'\\]/.test(relative)) {
    throw new Error("Model Whisper dan transkrip harus berada di dalam folder proyek");
  }
  return relative;
}

export function sampleTimestamps(duration: number, mode: "quick" | "deep"): number[] {
  if (!Number.isFinite(duration) || duration <= 0) throw new Error("Durasi video tidak valid");
  const count = Math.min(mode === "deep" ? 24 : 10, Math.max(3, Math.ceil(duration / (mode === "deep" ? 2.5 : 4))));
  return Array.from({ length: count }, (_, index) => Number((index * Math.max(0, duration - 0.15) / Math.max(1, count - 1)).toFixed(2)));
}
