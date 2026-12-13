import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { analysisRepo, frameworkRepo, jobRepo, videoRepo } from "@/lib/db/repositories";
import { runAnalysisJob } from "@/lib/analysis/runner";
import { makeAnalysisIdempotencyKey } from "@/lib/analysis/identity";
import { safeError, safeJson } from "@/lib/utils";
import { analysisContextSha256, normalizeUserWinningContext } from "@/lib/analysis/context";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    if (!env.deepEnabled) return NextResponse.json({ error: "Deep Analysis dinonaktifkan" }, { status: 403 });
    const { id } = await context.params;
    const video = videoRepo.get(id);
    if (!video) return NextResponse.json({ error: "Video tidak ditemukan" }, { status: 404 });
    const body = await request.json().catch(() => ({})) as { analysisId?: string };
    const sourceAnalysis = body.analysisId ? analysisRepo.get(body.analysisId) : undefined;
    if (!sourceAnalysis || String(sourceAnalysis.video_id) !== String(video.id)) {
      return NextResponse.json({ error: "Analisis sumber tidak ditemukan untuk video ini" }, { status: 404 });
    }
    const frameworkVersionId = sourceAnalysis.source_framework_version_id
      ? String(sourceAnalysis.source_framework_version_id)
      : null;
    if (frameworkVersionId && !frameworkRepo.getSelectableVersion(frameworkVersionId)) {
      return NextResponse.json({ error: "Framework sumber tidak lagi tersedia untuk analisis" }, { status: 409 });
    }
    const stored = safeJson<Record<string, unknown>>(String(sourceAnalysis.analysis_context_json || sourceAnalysis.job_analysis_context_json || "{}"), {});
    const userWinningContext = normalizeUserWinningContext(stored.userWinningContext || stored);
    const analysisContextHash = analysisContextSha256(userWinningContext);
    const key = makeAnalysisIdempotencyKey({
      videoId: String(video.id), frameworkVersionId, mode: "deep", model: env.vikeyDeepModel, analysisContextHash,
    });
    const job = jobRepo.create(String(video.id), frameworkVersionId, "deep", key, JSON.stringify({ userWinningContext }));
    setTimeout(() => void runAnalysisJob(String(job.id)), 10);
    return NextResponse.json({ job }, { status: 202 });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}
