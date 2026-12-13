import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const major = Number(process.versions.node.split(".")[0]);
if (major < 24) {
  console.error("Node.js 24 atau lebih baru diperlukan. Versi saat ini:", process.version);
  process.exit(1);
}

for (const directory of ["data", "storage/uploads", "storage/frames", "storage/audio", "storage/replication", "storage/exports", "storage/frameworks"]) {
  fs.mkdirSync(path.join(root, directory), { recursive: true });
}

const envTarget = path.join(root, ".env.local");
if (!fs.existsSync(envTarget)) {
  fs.copyFileSync(path.join(root, ".env.example"), envTarget);
  console.log("Dibuat: .env.local — isi VIKEY_API_KEY sebelum analisis.");
} else {
  console.log(".env.local sudah ada dan tidak ditimpa.");
}

const ffmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore", shell: process.platform === "win32" });
const ffprobe = spawnSync("ffprobe", ["-version"], { stdio: "ignore", shell: process.platform === "win32" });
if (ffmpeg.status !== 0 || ffprobe.status !== 0) {
  console.error("FFmpeg atau FFprobe belum tersedia di PATH.");
  process.exit(1);
}
console.log("FFmpeg dan FFprobe terdeteksi.");
const filters = spawnSync("ffmpeg", ["-hide_banner", "-filters"], { encoding: "utf8", windowsHide: true });
if (!/\bwhisper\b/.test(filters.stdout || "")) {
  console.error("FFmpeg perlu filter whisper (build dengan --enable-whisper) untuk mentranskripsikan audio video.");
  process.exit(1);
}
console.log("Filter Whisper tersedia. Simpan model multibahasa di local-models/ggml-base.bin.");

if (!fs.existsSync(path.join(root, "node_modules"))) {
  console.log("Menginstal dependency npm...");
  const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
  const install = spawnSync(npmCommand, ["install"], { stdio: "inherit", cwd: root, shell: false });
  if (install.status !== 0) process.exit(install.status || 1);
}

console.log("Setup selesai. Isi .env.local, lalu jalankan: npm run dev");
