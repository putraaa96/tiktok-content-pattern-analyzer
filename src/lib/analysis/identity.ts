import { createHash } from "node:crypto";
import type { AnalysisMode } from "../types.ts";

export const ANALYSIS_PROMPT_VERSION = "5.0.0";
export const ANALYSIS_SCHEMA_VERSION = "4.0.0";
export const ANALYSIS_RUBRIC_VERSION = "2.0.0";
export const ANALYSIS_PROVIDER = "vikey-frames-whisper-v1";

export function frameworkIdentity(frameworkVersionId: unknown): string {
  if (typeof frameworkVersionId !== "string") return "no-framework";
  const normalized = frameworkVersionId.trim();
  return normalized || "no-framework";
}

export function resolveJobFramework<T>(
  frameworkVersionId: unknown,
  getVersionById: (versionId: string) => T | undefined,
): T | null {
  const identity = frameworkIdentity(frameworkVersionId);
  if (identity === "no-framework") return null;
  const framework = getVersionById(identity);
  if (!framework) throw new Error(`Framework version job tidak ditemukan: ${identity}`);
  return framework;
}

export function makeAnalysisIdempotencyKey(input: {
  videoId: string;
  frameworkVersionId: string | null;
  mode: AnalysisMode;
  model: string;
  analysisContextHash?: string | null;
}): string {
  return [
    input.videoId,
    frameworkIdentity(input.frameworkVersionId),
    input.mode,
    input.model,
    input.analysisContextHash || "no-winning-context",
    ANALYSIS_PROMPT_VERSION,
  ].join(":");
}

export function makeAnalysisCacheKey(input: {
  videoHash: string;
  frameworkVersionId: string | null;
  frameworkContractSha256?: string | null;
  mode: AnalysisMode;
  model: string;
  analysisContextHash?: string | null;
}): string {
  const identity = frameworkIdentity(input.frameworkVersionId);
  const digest = createHash("sha256").update([
    input.videoHash,
    identity,
    input.frameworkContractSha256 || "no-contract",
    input.analysisContextHash || "no-winning-context",
    input.mode,
    ANALYSIS_PROVIDER,
    input.model,
    ANALYSIS_PROMPT_VERSION,
    ANALYSIS_SCHEMA_VERSION,
    ANALYSIS_RUBRIC_VERSION,
  ].join("|")).digest("hex");
  return `analysis-cache:${input.mode}:${identity}:${digest}`;
}
