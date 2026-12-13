import path from "node:path";

function numberEnv(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  databasePath: path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATABASE_PATH || "./data/tiktok-analyzer.db"),
  storageRoot: path.resolve(process.cwd(), "storage"),
  vikeyApiKey: process.env.VIKEY_API_KEY || "",
  vikeyBaseUrl: process.env.VIKEY_BASE_URL || "https://api.vikey.ai/v1",
  vikeyModel: process.env.VIKEY_MODEL || "gemini/gemini-3.8-flash",
  vikeyDeepModel: process.env.VIKEY_DEEP_MODEL || process.env.VIKEY_MODEL || "gemini/gemini-3.8-flash",
  vikeyReplicationModel: process.env.VIKEY_REPLICATION_MODEL || process.env.VIKEY_MODEL || "gemini/gemini-3.8-flash",
  vikeyInputUsdPerMillion: numberEnv("VIKEY_INPUT_USD_PER_MILLION", 0),
  vikeyOutputUsdPerMillion: numberEnv("VIKEY_OUTPUT_USD_PER_MILLION", 0),
  // Batas token "thinking" (reasoning tersembunyi) sebelum model menulis output.
  // Tanpa ini, model bisa "berpikir" tanpa batas atas dan token itu ikut ditagih
  // sebagai output. Default 8192 moderat; override lewat .env.local kalau perlu.
  vikeyThinkingBudget: numberEnv("VIKEY_THINKING_BUDGET", 8192),
  whisperModelPath: process.env.WHISPER_MODEL_PATH || "local-models/ggml-base.bin",
  whisperVadModelPath: process.env.WHISPER_VAD_MODEL_PATH || "",
  mediaTtlHours: numberEnv("MEDIA_TTL_HOURS", 24),
  monthlyBudgetUsd: numberEnv("MONTHLY_AI_BUDGET_USD", 20),
  maxUploadMb: numberEnv("MAX_UPLOAD_MB", 200),
  deepEnabled: process.env.DEEP_ANALYSIS_ENABLED !== "false",
  appUrl: process.env.APP_URL || "http://localhost:3000",
  kalodataApiKey: process.env.KALODATA_API_KEY || "",
  kalodataApiBaseUrl: process.env.KALODATA_API_BASE_URL || "",
  tikwmApiBaseUrl: process.env.TIKWM_API_BASE_URL || "https://www.tikwm.com/api/"
};

export function assertAnalysisEnv(): void {
  const placeholders = ["MASUKKAN_", "INPUT_", "YOUR_"];
  if (!env.vikeyApiKey || placeholders.some((p) => env.vikeyApiKey.toUpperCase().startsWith(p))) {
    throw new Error("VIKEY_API_KEY belum diisi di .env.local");
  }
  if (!env.vikeyModel || placeholders.some((p) => env.vikeyModel.toUpperCase().startsWith(p))) {
    throw new Error("VIKEY_MODEL belum diisi di .env.local");
  }
  const base = new URL(env.vikeyBaseUrl);
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash || base.hostname !== "api.vikey.ai") {
    throw new Error("VIKEY_BASE_URL harus memakai alamat HTTPS resmi Vikey");
  }
}
