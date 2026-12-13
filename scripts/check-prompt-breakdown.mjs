import { buildAnalysisPrompt } from "../src/lib/analysis/prompt.ts";
import { analysisResponseSchema } from "../src/lib/analysis/schema.ts";

const promptText = buildAnalysisPrompt({
  mode: "quick",
  frameworkContract: null,
  metadata: { duration: 30, width: 1080, height: 1920, format: "mp4", sizeBytes: 0 },
  userWinningContext: { declaredWinning: false, metricSnapshotId: null, providedMetrics: { views: null, likes: null, comments: null, shares: null, orders: null, gmv: null } },
});

const schemaText = JSON.stringify(analysisResponseSchema);

console.log("Panjang prompt instruksi:", promptText.length, "karakter, ~", Math.ceil(promptText.length / 4), "token");
console.log("Panjang schema JSON:", schemaText.length, "karakter, ~", Math.ceil(schemaText.length / 4), "token");