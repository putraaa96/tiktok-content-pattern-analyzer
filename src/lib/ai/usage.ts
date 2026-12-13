export function estimateGeminiCost(input: {
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  inputUsdPerMillion: number;
  outputUsdPerMillion: number;
}): number {
  const billedOutputTokens = input.outputTokens + input.thinkingTokens;
  return input.inputTokens / 1_000_000 * input.inputUsdPerMillion
    + billedOutputTokens / 1_000_000 * input.outputUsdPerMillion;
}

export function estimateVikeyCost(input: {
  inputTokens: number;
  outputTokens: number;
  inputUsdPerMillion: number;
  outputUsdPerMillion: number;
}): number {
  return input.inputTokens / 1_000_000 * input.inputUsdPerMillion
    + input.outputTokens / 1_000_000 * input.outputUsdPerMillion;
}
