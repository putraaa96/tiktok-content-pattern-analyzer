export interface GeminiSchemaViolation {
  path: string;
  keyword: "minItems" | "maxItems";
  value: unknown;
}

export function findGeminiArrayBoundKeywords(schema: unknown): GeminiSchemaViolation[] {
  const violations: GeminiSchemaViolation[] = [];
  function visit(value: unknown, path: string): void {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => visit(item, `${path}[${index}]`));
      return;
    }
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      const childPath = path ? `${path}.${key}` : key;
      if (key === "minItems" || key === "maxItems") {
        violations.push({ path: childPath, keyword: key, value: child });
      }
      visit(child, childPath);
    }
  }
  visit(schema, "$");
  return violations;
}

export function assertGeminiSchemaHasNoArrayBounds(schema: unknown, label = "Gemini response schema"): void {
  const violations = findGeminiArrayBoundKeywords(schema);
  if (violations.length === 0) return;
  throw new Error(`${label} tidak boleh memuat ${violations.map((item) => `${item.keyword} di ${item.path}`).join(", ")}. Paksa jumlah array lewat prompt, validasi server, dan targeted repair.`);
}
