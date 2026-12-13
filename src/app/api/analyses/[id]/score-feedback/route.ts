import { NextRequest, NextResponse } from "next/server";
import { analysisRepo, telemetryRepo } from "@/lib/db/repositories";
import { env } from "@/lib/env";
import { frameworkContractSchema, type FrameworkContract } from "@/lib/frameworks/contracts";
import { generateJsonWithVikey } from "@/lib/ai/vikey";
import { buildScoreFeedbackPrompt, scoreFeedbackResponseSchema, scoreFeedbackSchema, validateScoreFeedback } from "@/lib/analysis/feedback";
import type { ScoreKey } from "@/lib/types";
import { safeError, safeJson } from "@/lib/utils";

const SCORE_KEYS = new Set<ScoreKey>(["hook","clarity","angle","formatFit","storytelling","ctaFit"]);

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json() as { scoreKey?: string };
    if (!body.scoreKey || !SCORE_KEYS.has(body.scoreKey as ScoreKey)) {
      return NextResponse.json({ error: "Dimensi skor tidak valid" }, { status: 400 });
    }
    const scoreKey = body.scoreKey as ScoreKey;
    const analysis = analysisRepo.get(id);
    if (!analysis) return NextResponse.json({ error: "Analisis tidak ditemukan" }, { status: 404 });
    const part = analysis.result.contentScore[scoreKey];
    if (part.improvement && part.example) return NextResponse.json({ improvement: part.improvement, example: part.example, cached: true });
    const rawContract = safeJson(String(analysis.framework_contract_json || ""), null);
    const parsedContract = frameworkContractSchema.safeParse(rawContract);
    const contract: FrameworkContract | null = parsedContract.success ? parsedContract.data : null;
    const output = await generateJsonWithVikey({
      model: env.vikeyModel,
      prompt: buildScoreFeedbackPrompt({ scoreKey, result: analysis.result, contract }),
      responseJsonSchema: scoreFeedbackResponseSchema,
      maxOutputTokens: 4_096,
      temperature: 0.2,
      validateResult: (result) => validateScoreFeedback(result, contract),
    });
    const feedback = scoreFeedbackSchema.parse(output.result);
    analysis.result.contentScore[scoreKey] = { ...part, improvement: feedback.improvement, example: feedback.example };
    analysisRepo.updateResult(id, analysis.result);
    telemetryRepo.record({
      entityType: "analysis_score_feedback", entityId: `${id}:${scoreKey}`, event: "score_feedback_generated",
      model: env.vikeyModel, inputTokens: output.inputTokens, outputTokens: output.outputTokens,
      thinkingTokens: output.thinkingTokens, latencyMs: output.latencyMs, cost: output.estimatedCostUsd,
    });
    return NextResponse.json({ improvement: feedback.improvement, example: feedback.example, cached: false });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}
