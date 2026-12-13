import "server-only";
import fs from "node:fs/promises";
import type { AnalysisMode, VideoMetadata } from "@/lib/types";
import { env } from "@/lib/env";
import { analysisRepo, frameworkRepo, jobRepo, makeCacheKey, telemetryRepo, videoRepo } from "@/lib/db/repositories";
import { analyzeWithVikey } from "@/lib/ai/vikey";
import { buildAnalysisPrompt } from "@/lib/analysis/prompt";
import { analysisResponseSchema, normalizeAnalysis, validateAnalysisOutput } from "@/lib/analysis/schema";
import { validateClaims } from "@/lib/analysis/claims";
import { analysisContextSha256, normalizeUserWinningContext } from "@/lib/analysis/context";
import { resolveJobFramework } from "@/lib/analysis/identity";
import { frameworkContractSchema, type FrameworkContract } from "@/lib/frameworks/contracts";
import { safeError, safeJson } from "@/lib/utils";

const activeJobs = new Set<string>();

export async function runAnalysisJob(jobId: string): Promise<void> {
  if (activeJobs.has(jobId)) return;
  activeJobs.add(jobId);
  try {
    const job = jobRepo.get(jobId);
    if (!job) throw new Error("Job tidak ditemukan");
    const mode = job.mode as AnalysisMode;
    const video = videoRepo.get(String(job.video_id));
    if (!video) throw new Error("Video tidak ditemukan");
    if (!video.local_path) throw new Error("Media belum tersedia. Upload video manual diperlukan untuk analisis lokal.");
    await fs.access(String(video.local_path));
    // NULL means an explicit no-framework analysis. Never replace it with a
    // globally active framework, because that changes both semantics and cache identity.
    const framework = resolveJobFramework(job.framework_version_id, (versionId) => frameworkRepo.getSelectableVersion(versionId));
    const frameworkContract: FrameworkContract | null = framework
      ? frameworkContractSchema.parse(safeJson(String(framework.contract_json || ""), null))
      : null;
    const storedContext = safeJson<Record<string, unknown>>(String(job.analysis_context_json || "{}"), {});
    const userWinningContext = normalizeUserWinningContext(storedContext.userWinningContext || storedContext);
    const usage = telemetryRepo.monthUsage();
    if (mode === "deep" && Number(usage.estimated_cost_usd) >= env.monthlyBudgetUsd) throw new Error("Deep Analysis dinonaktifkan karena soft monthly budget telah tercapai");
    jobRepo.incrementAttempt(jobId);
    if (job.status === "FAILED") jobRepo.transition(jobId, "QUEUED", 5, "Mencoba ulang setelah gagal");
    jobRepo.transition(jobId, mode === "deep" ? "DEEP_ANALYZING" : "QUICK_ANALYZING", 15, "Menyiapkan frame dan transkrip untuk Vikey");
    telemetryRepo.record({ jobId, event: mode === "deep" ? "deep_requested" : "quick_started", model: mode === "deep" ? env.vikeyDeepModel : env.vikeyModel });
    const model = mode === "deep" ? env.vikeyDeepModel : env.vikeyModel;
    const frameworkVersionId = framework ? String(framework.id) : null;
    const frameworkContractSha256 = framework?.contract_sha256 ? String(framework.contract_sha256) : null;
    const analysisContextHash = analysisContextSha256(userWinningContext);
    const cacheKey = makeCacheKey(String(video.file_hash), frameworkVersionId, mode, model, frameworkContractSha256, analysisContextHash);
    const cached = analysisRepo.findCache(cacheKey);
    if (cached) {
      jobRepo.transition(jobId, mode === "deep" ? "COMPLETED" : "QUICK_COMPLETED", 90, "Menggunakan hasil cache");
      if (mode === "quick") jobRepo.transition(jobId, "COMPLETED", 100, "Selesai dari cache");
      return;
    }
    const metadata: VideoMetadata = {
      duration: Number(video.duration_seconds) || 0, width: Number(video.width) || 0, height: Number(video.height) || 0,
      format: String(video.format || "video"), sizeBytes: Number(video.size_bytes) || 0
    };
    const output = await analyzeWithVikey({
      filePath: String(video.local_path),
      durationSeconds: Number(video.duration_seconds) || 0,
      mode,
      mimeType: String(video.mime_type || "video/mp4"),
      model,
      prompt: buildAnalysisPrompt({ mode, frameworkContract, metadata, userWinningContext })
        + "\n\nSUMBER MEDIA: Anda menerima frame contoh dengan timestamp serta draf transkrip Whisper, bukan MP4 lengkap. Jangan menyatakan melihat gerakan, transisi, ucapan, atau teknik compositing di antara frame bila buktinya tidak ada. Bedakan teks overlay dari ucapan. Transkrip Whisper bisa salah terutama saat musik; bila tidak ada ucapan yang dapat diverifikasi, isi transcript []. Jangan menyimpulkan manfaat produk terbukti hanya dari before/after visual. Nyatakan batasan sampling dan audio secara jujur.",
      responseJsonSchema: analysisResponseSchema,
      maxOutputTokens: 32_768,
      validateResult: (candidate) => {
        const semanticErrors = validateAnalysisOutput(candidate, { frameworkContract, userWinningContext, mode });
        if (semanticErrors.length) return semanticErrors;
        const normalized = normalizeAnalysis(candidate, {
          mode, frameworkVersionId, frameworkName: framework ? String(framework.framework_name) : null,
          frameworkContractSha256, frameworkContract, userWinningContext,
        });
        return validateClaims(normalized);
      },
    });
    jobRepo.transition(jobId, mode === "deep" ? "DEEP_ANALYZING" : "QUICK_ANALYZING", 80, "Memvalidasi evidence dan brief");
    const result = normalizeAnalysis(output.result, {
      mode,
      frameworkVersionId,
      frameworkName: framework ? String(framework.framework_name) : null,
      frameworkContractSha256,
      frameworkContract,
      userWinningContext,
    });
    const violations = validateClaims(result);
    if (violations.length) throw new Error(`Output Vikey melanggar validator klaim: ${violations.join("; ")}`);
    analysisRepo.create({ jobId, videoId: String(video.id), mode, result, model, inputTokens: output.inputTokens,
      outputTokens: output.outputTokens, thinkingTokens: output.thinkingTokens, latencyMs: output.latencyMs,
      estimatedCostUsd: output.estimatedCostUsd, cacheKey, frameworkContractSha256,
      analysisContextJson: JSON.stringify({
        frameworkVersionId,
        frameworkIdentity: frameworkVersionId || "no-framework",
        mode,
        userWinningContext,
      }) });
    telemetryRepo.record({ jobId, event: mode === "deep" ? "deep_completed" : "quick_completed", model,
      inputTokens: output.inputTokens, outputTokens: output.outputTokens, thinkingTokens: output.thinkingTokens,
      latencyMs: output.latencyMs, cost: output.estimatedCostUsd });
    jobRepo.transition(jobId, mode === "deep" ? "COMPLETED" : "QUICK_COMPLETED", 95, "Hasil tersimpan");
    if (mode === "quick") jobRepo.transition(jobId, "COMPLETED", 100, "Analisis selesai");
  } catch (error) {
    const message = safeError(error);
    jobRepo.fail(jobId, "ANALYSIS_FAILED", message);
    telemetryRepo.record({ jobId, event: "analysis_failed", errorCode: "ANALYSIS_FAILED" });
  } finally {
    activeJobs.delete(jobId);
  }
}
