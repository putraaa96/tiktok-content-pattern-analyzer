import type { AnalysisResult } from "../types.ts";

const forbiddenActualClaims = [
  { key: "retention", pattern: /retention\s*(rate|aktual)?\s*[:=]\s*\d/i },
  { key: "completion", pattern: /completion\s*(rate|aktual)?\s*[:=]\s*\d/i },
  { key: "gmv", pattern: /\b(gmv|revenue|omzet)\s*[:=]?\s*(rp|\$)?\s*\d/i },
  { key: "conversion", pattern: /conversion\s*(rate)?\s*[:=]\s*\d/i },
  { key: "product_clicks", pattern: /product\s*clicks?\s*[:=]\s*\d/i },
];

export function validateClaims(result: AnalysisResult): string[] {
  // Jangan memindai objek konteks pengguna: angka di sana memang input manual.
  const serialized = JSON.stringify({
    summary: result.summary,
    creativeAnatomy: result.creativeAnatomy,
    winningPotential: result.winningPotential,
    frameworkAnalysis: result.frameworkAnalysis,
    patternsToReplicate: result.patternsToReplicate,
    briefs: result.briefs,
  });
  const violations = forbiddenActualClaims
    .filter(({ key, pattern }) => !(key === "gmv" && result.userWinningContext.providedMetrics.gmv !== null) && pattern.test(serialized))
    .map(({ pattern }) => `Klaim terlarang cocok dengan ${pattern}`);
  for (const brief of result.briefs) {
    for (const line of brief.voiceOver) {
      if (line.trim().split(/\s+/).length > 22) violations.push(`Dialog lebih dari 22 kata pada brief ${brief.title}`);
    }
  }
  return violations;
}
