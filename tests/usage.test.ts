import test from "node:test";
import assert from "node:assert/strict";
import { estimateGeminiCost } from "../src/lib/ai/usage.ts";

test("estimasi Gemini mengenakan tarif output pada response dan thinking tokens", () => {
  const cost = estimateGeminiCost({
    inputTokens: 1_000_000,
    outputTokens: 500_000,
    thinkingTokens: 500_000,
    inputUsdPerMillion: 0.30,
    outputUsdPerMillion: 2.50,
  });
  assert.equal(cost, 2.80);
});
