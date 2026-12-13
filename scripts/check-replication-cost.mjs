// scripts/check-replication-cost.mjs
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/tiktok-analyzer.db");
const db = new DatabaseSync(dbPath, { readOnly: true });

const projectId = "rep_99c46d5c-4917-4abd-8c78-654a342b696c";

const rows = db.prepare(
  "SELECT input_tokens, output_tokens, estimated_cost_usd, model FROM ai_events WHERE entity_id = ? AND event_name = 'replication_plan_batch'"
).all(projectId);

console.log(`Jumlah batch call untuk project ini: ${rows.length}`);
let totalInput = 0, totalOutput = 0, totalCost = 0;
rows.forEach((r, i) => {
  console.log(`Batch ${i + 1}: input=${r.input_tokens}, output=${r.output_tokens}, cost=$${r.estimated_cost_usd}, model=${r.model}`);
  totalInput += Number(r.input_tokens);
  totalOutput += Number(r.output_tokens);
  totalCost += Number(r.estimated_cost_usd);
});
console.log(`\nTOTAL: input=${totalInput}, output=${totalOutput}, estimatedCostUsd=$${totalCost}`);

db.close();