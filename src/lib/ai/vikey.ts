import "server-only";
import fs from "node:fs/promises";
import { env, assertAnalysisEnv } from "@/lib/env";
import { assertGeminiSchemaHasNoArrayBounds } from "@/lib/ai/gemini-schema";
import { prepareLocalMedia } from "@/lib/ai/media";
import { estimateVikeyCost } from "@/lib/ai/usage";

export interface VKeyJsonInput {
  prompt: string;
  model: string;
  inlineImages?: Array<{ filePath: string; mimeType: string }>;
  responseJsonSchema?: Record<string, unknown>;
  maxOutputTokens?: number;
  temperature?: number;
  validateResult?: (result: unknown) => string[];
}

function parseJson(text: string): unknown {
  const clean = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try { return JSON.parse(clean); } catch {
    const start = clean.indexOf("{"); const end = clean.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(clean.slice(start, end + 1));
    throw new Error("Respons Vikey bukan JSON valid");
  }
}

interface VKeyResponse {
  choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    completion_tokens_details?: { reasoning_tokens?: number };
  };
  error?: { message?: string };
}

export async function requestVikeyJson(input: VKeyJsonInput & { imageContents?: Array<{ timestamp?: number; filePath: string; mimeType: string }>; transcript?: string }) {
  assertAnalysisEnv();
  if (input.responseJsonSchema) assertGeminiSchemaHasNoArrayBounds(input.responseJsonSchema, "Schema output Vikey");
  const started = Date.now();
  const images = input.imageContents || input.inlineImages || [];
  const content: Array<{ type: string; text?: string; image_url?: { url: string } }> = [];
  for (const image of images) {
    if ("timestamp" in image && typeof image.timestamp === "number") content.push({ type: "text", text: `Frame pada detik ${image.timestamp.toFixed(2)}:` });
    const bytes = await fs.readFile(image.filePath);
    content.push({ type: "image_url", image_url: { url: `data:${image.mimeType};base64,${bytes.toString("base64")}` } });
  }
  const schemaInstructions = input.responseJsonSchema
    ? `\n\nSTRUKTUR JSON WAJIB (schema; provider tidak memaksakan schema ini, validasi dilakukan di server):\n${JSON.stringify(input.responseJsonSchema)}\nSemua field wajib sesuai schema. Jangan tambah field. Jumlah dan urutan array ikuti aturan dalam instruksi tugas.`
    : "";
  const transcript = input.transcript === undefined ? "" : `\n\nTRANSKRIP WHISPER LOKAL (draf ASR, mungkin keliru; jangan mengarang dialog):\n${input.transcript || "Tidak tersedia / tidak terdeteksi."}\nJangan menganggap teks overlay sebagai ucapan. Jika hanya ada musik atau ucapan tidak jelas, transcript hasil harus [].`;
  let repair = "";
  let lastError = "";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const text = input.prompt + transcript + schemaInstructions + (repair ? `\n\nOUTPUT SEBELUMNYA GAGAL VALIDASI. Perbaiki HANYA masalah berikut dan kembalikan satu object JSON:\n${repair}\nOutput sebelumnya (potongan): ${lastError.slice(0, 2_000)}` : "\n\nJawab hanya satu object JSON valid, tanpa markdown.");
    const body = {
      model: input.model,
      messages: [{ role: "user", content: [{ type: "text", text }, ...content] }],
      response_format: { type: "json_object" },
      temperature: input.temperature ?? 0.15,
      max_tokens: input.maxOutputTokens ?? 32_768,
      stream: false,
    };
    if (attempt === 0) {
  const imageCount = content.filter((c) => c.type === "image_url").length;
  const imageBase64Chars = content.filter((c) => c.type === "image_url")
    .reduce((sum, c) => sum + (c.image_url?.url?.length || 0), 0);
  console.log("[TOKEN DEBUG]", {
    textInstructionChars: text.length,
    imageCount,
    imageBase64Chars,
    imageBase64EstTokens: Math.ceil(imageBase64Chars / 4),
  });
}
    const response = await fetch(`${env.vikeyBaseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST", headers: { Authorization: `Bearer ${env.vikeyApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body), signal: AbortSignal.timeout(240_000),
    });
    const data = await response.json() as VKeyResponse;
    if (!response.ok) {
      if (response.status === 429 && attempt < 2) { await new Promise((resolve) => setTimeout(resolve, 4_000)); continue; }
      throw new Error(`Vikey API gagal (${response.status}): ${String(data.error?.message || "Permintaan ditolak").slice(0, 250)}`);
    }
    const raw = data.choices?.[0]?.message?.content;
    const answer = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map((item) => item.text || "").join("") : "";
    try {
      const result = parseJson(answer);
      const violations = input.validateResult?.(result) || [];
      if (violations.length) throw new Error(violations.slice(0, 20).join("; "));
      const inputTokens = data.usage?.prompt_tokens || 0;
      // Vikey completion_tokens already includes reasoning tokens: never charge them twice.
      const outputTokens = data.usage?.completion_tokens || 0;
      const thinkingTokens = data.usage?.completion_tokens_details?.reasoning_tokens || 0;
      return { result, inputTokens, outputTokens, thinkingTokens, latencyMs: Date.now() - started,
        estimatedCostUsd: estimateVikeyCost({ inputTokens, outputTokens, inputUsdPerMillion: env.vikeyInputUsdPerMillion, outputUsdPerMillion: env.vikeyOutputUsdPerMillion }) };
    } catch (error) {
      repair = String((error as Error).message).slice(0, 2_500);
      lastError = answer;
      if (attempt === 2) throw new Error(`Output Vikey gagal validasi setelah perbaikan: ${repair}`);
    }
  }
  throw new Error("Vikey tidak menghasilkan output JSON valid");
}

export async function generateJsonWithVikey(input: VKeyJsonInput) { return requestVikeyJson(input); }

export async function analyzeWithVikey(input: VKeyJsonInput & { filePath: string; mimeType: string; durationSeconds: number; mode: "quick" | "deep" }) {
  const media = await prepareLocalMedia({ filePath: input.filePath, durationSeconds: input.durationSeconds, mode: input.mode });
  try {
    return await requestVikeyJson({ ...input,
      imageContents: media.frames.map((frame) => ({ ...frame, mimeType: "image/jpeg" })),
      transcript: media.transcript,
    });
  } finally { await media.cleanup(); }
}
