import { z } from "zod";
import type { FrameworkContract } from "../frameworks/contracts.ts";
import type { AnalysisResult, ScoreKey } from "../types.ts";
import { SCORE_PARTS } from "./schema.ts";

export const scoreFeedbackSchema = z.object({
  improvement: z.object({ text: z.string().trim().min(1).max(2_000), frameworkRefs: z.array(z.string()).max(30) }).strip(),
  example: z.string().trim().min(1).max(2_000),
}).strip();

export const scoreFeedbackResponseSchema: Record<string, unknown> = {
  type: "object", required: ["improvement", "example"],
  properties: {
    improvement: {
      type: "object", required: ["text", "frameworkRefs"],
      properties: { text: { type: "string" }, frameworkRefs: { type: "array", items: { type: "string" } } },
    },
    example: { type: "string" },
  },
};

export function validateScoreFeedback(raw: unknown, contract: FrameworkContract | null): string[] {
  const parsed = scoreFeedbackSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
  const refs = parsed.data.improvement.frameworkRefs;
  const generatedText = `${parsed.data.improvement.text}\n${parsed.data.example}`;
  const unsafePatterns = [
    /\b(harga|diskon|promo)\s*(rp|\d|[:=])/i,
    /\b(gmv|revenue|omzet|conversion|retention|completion)\s*[:=]?\s*(rp|\$)?\s*\d/i,
    /\b(testimoni|terbukti|dijamin)\b/i,
  ];
  const safetyErrors = unsafePatterns.filter((pattern) => pattern.test(generatedText)).map((pattern) => `Feedback memuat klaim yang tidak boleh dibuat: ${pattern}`);
  if (!contract) return [...safetyErrors, ...(refs.length ? ["frameworkRefs wajib [] saat analisis tanpa framework"] : [])];
  const ids = new Set(contract.constructs.map((construct) => construct.id));
  const errors = refs.filter((ref) => !ids.has(ref)).map((ref) => `frameworkRefs tidak dikenal: ${ref}`);
  if (!refs.length) errors.push("frameworkRefs wajib memuat sedikitnya satu constructId");
  return [...safetyErrors, ...errors];
}

export const SCORE_FEEDBACK_KEYS: ScoreKey[] = SCORE_PARTS.map((item) => item.key);

export const scoreFeedbackBatchSchema = z.object(
  Object.fromEntries(SCORE_FEEDBACK_KEYS.map((key) => [key, scoreFeedbackSchema])),
).strip();

export const scoreFeedbackBatchResponseSchema: Record<string, unknown> = {
  type: "object",
  required: [...SCORE_FEEDBACK_KEYS],
  properties: Object.fromEntries(SCORE_FEEDBACK_KEYS.map((key) => [key, scoreFeedbackResponseSchema])),
};

export function validateScoreFeedbackBatch(raw: unknown, contract: FrameworkContract | null): string[] {
  const parsed = scoreFeedbackBatchSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
  return SCORE_FEEDBACK_KEYS.flatMap((key) =>
    validateScoreFeedback(parsed.data[key], contract).map((error) => `${key}: ${error}`));
}

export function buildScoreFeedbackBatchPrompt(input: {
  result: AnalysisResult;
  contract: FrameworkContract | null;
}): string {
  const dimensions = SCORE_PARTS.map(({ key, label }) => {
    const part = input.result.contentScore[key];
    const evidence = input.result.evidence.filter((item) => part.evidenceIds.includes(item.id));
    return `DIMENSI ${key} (${label}), skor ${part.score}/${part.max}.\nPENYEBAB: ${part.cause}\nEVIDENCE: ${JSON.stringify(evidence)}`;
  }).join("\n\n");
  return `Anda memberi saran perbaikan kreatif untuk seluruh dimensi Content Score video vertikal sekaligus dalam satu keluaran.

${dimensions}

FRAMEWORK CONTRACT: ${input.contract ? JSON.stringify(input.contract) : "tidak ada"}

Kembalikan satu object JSON dengan satu properti untuk setiap dimensi (${SCORE_FEEDBACK_KEYS.join(", ")}). Setiap properti berisi:
- improvement.text: satu saran yang spesifik, dapat dilakukan, dan berhubungan langsung dengan penyebab dimensi tersebut.
- improvement.frameworkRefs: sedikitnya satu constructId valid bila ada framework; [] bila tanpa framework.
- example: contoh penerapan singkat dalam Bahasa Indonesia.

Jangan mengarang harga, promo, diskon, testimoni, fitur, bahan, manfaat, atau metrik performa. Jangan menjanjikan hasil. Jika contoh berupa dialog sekitar 10 detik, maksimal 22 kata. JSON valid saja.`;
}

export function buildScoreFeedbackPrompt(input: {
  scoreKey: ScoreKey;
  result: AnalysisResult;
  contract: FrameworkContract | null;
}): string {
  const scoreDefinition = SCORE_PARTS.find((item) => item.key === input.scoreKey)!;
  const part = input.result.contentScore[input.scoreKey];
  const evidence = input.result.evidence.filter((item) => part.evidenceIds.includes(item.id));
  return `Anda memberi saran perbaikan kreatif untuk satu dimensi Content Score video vertikal.

DIMENSI: ${scoreDefinition.label}, skor ${part.score}/${part.max}.
PENYEBAB: ${part.cause}
EVIDENCE: ${JSON.stringify(evidence)}
FRAMEWORK CONTRACT: ${input.contract ? JSON.stringify(input.contract) : "tidak ada"}

Kembalikan JSON berisi:
- improvement.text: satu saran yang spesifik, dapat dilakukan, dan berhubungan langsung dengan penyebab.
- improvement.frameworkRefs: sedikitnya satu constructId valid bila ada framework; [] bila tanpa framework.
- example: contoh penerapan singkat dalam Bahasa Indonesia.

Jangan mengarang harga, promo, diskon, testimoni, fitur, bahan, manfaat, atau metrik performa. Jangan menjanjikan hasil. Jika contoh berupa dialog sekitar 10 detik, maksimal 22 kata. JSON valid saja.`;
}
