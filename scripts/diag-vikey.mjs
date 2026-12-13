import { assertGeminiSchemaHasNoArrayBounds } from "../src/lib/ai/gemini-schema.ts";
import { frameworkContractResponseSchema } from "../src/lib/frameworks/contracts.ts";
import { analysisResponseSchema } from "../src/lib/analysis/schema.ts";
import { replicationPlannerResponseSchema } from "../src/lib/replication/planner-schema.ts";
import { scoreFeedbackResponseSchema } from "../src/lib/analysis/feedback.ts";

const schemas = {
  framework: frameworkContractResponseSchema,
  analysis: analysisResponseSchema,
  planner: replicationPlannerResponseSchema,
  "planner-image": replicationPlannerResponseSchema,
  feedback: scoreFeedbackResponseSchema,
};
for (const [name, schema] of Object.entries(schemas)) {
  assertGeminiSchemaHasNoArrayBounds(schema, name);
  if (!schema || schema.type !== "object") throw new Error(`Schema ${name} harus object`);
  console.log(`[${name}] siap; JSON schema dikirim sebagai instruksi prompt dan divalidasi di server.`);
}
console.log("Vikey tidak menjamin response_format json_schema: aplikasi memakai json_object + validasi dan targeted repair.");
