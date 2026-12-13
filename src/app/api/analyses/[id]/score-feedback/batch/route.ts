import { NextRequest, NextResponse } from "next/server";
import { analysisRepo, telemetryRepo } from "@/lib/db/repositories";
import { env } from "@/lib/env";
import { frameworkContractSchema, type FrameworkContract } from "@/lib/frameworks/contracts";
import { generateJsonWithVikey } from "@/lib/ai/vikey";
import { buildScoreFeedbackBatchPrompt, scoreFeedbackBatchResponseSchema, scoreFeedbackBatchSchema, validateScoreFeedbackBatch, SCORE_FEEDBACK_KEYS } from "@/lib/analysis/feedback";
import { safeError, safeJson } from "@/lib/utils";

export async function POST(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const analysis = analysisRepo.get(id);
    if (!analysis) return NextResponse.json({ error: "Analisis tidak ditemukan" }, { status: 404 });
    const missing = SCORE_FEEDBACK_KEYS.filter((key) => {
      const part = analysis.result.contentScore[key];
      return !(part.improvement && part.example);
    });
    if (!missing.length) {
      const feedback = Object.fromEntries(SCORE_FEEDBACK_KEYS.map((key) => [key, {
        improvement: analysis.result.contentScore[key].improvement,
        example: analysis.result.contentScore[key].example,
      }]));
      return NextResponse.json({ feedback, cached: true });
    }
    const rawContract = safeJson(String(analysis.framework_contract_json || ""), null);
    const parsedContract = frameworkContractSchema.safeParse(rawContract);
    const contract: FrameworkContract | null = parsedContract.success ? parsedContract.data : null;
    const output = await generateJsonWithVikey({
      model: env.vikeyModel,
      prompt: buildScoreFeedbackBatchPrompt({ result: analysis.result, contract }),
      responseJsonSchema: scoreFeedbackBatchResponseSchema,
      maxOutputTokens: 16_384,
      temperature: 0.2,
      validateResult: (result) => validateScoreFeedbackBatch(result, contract),
    });
    const feedback = scoreFeedbackBatchSchema.parse(output.result);
    for (const key of SCORE_FEEDBACK_KEYS) {
      const part = analysis.result.contentScore[key];
      analysis.result.contentScore[key] = { ...part, improvement: feedback[key].improvement, example: feedback[key].example };
    }
    analysisRepo.updateResult(id, analysis.result);
    telemetryRepo.record({
      entityType: "analysis_score_feedback_batch", entityId: id, event: "score_feedback_batch_generated",
      model: env.vikeyModel, inputTokens: output.inputTokens, outputTokens: output.outputTokens,
      thinkingTokens: output.thinkingTokens, latencyMs: output.latencyMs, cost: output.estimatedCostUsd,
    });
    return NextResponse.json({ feedback, cached: false });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}
