// scripts/check-token-usage.mjs
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/tiktok-analyzer.db");
const db = new DatabaseSync(dbPath, { readOnly: true });

function printStats(label, rows, column) {
  const values = rows.map((r) => Number(r[column])).filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (!values.length) {
    console.log(`\n[${label}] Tidak ada data.`);
    return;
  }
  const p95Index = Math.min(values.length - 1, Math.floor(0.95 * values.length));
  console.log(`\n[${label}]`);
  console.log(`  total_runs = ${values.length}`);
  console.log(`  min        = ${values[0]}`);
  console.log(`  avg        = ${Math.round(values.reduce((a, b) => a + b, 0) / values.length)}`);
  console.log(`  p95        = ${values[p95Index]}`);
  console.log(`  max        = ${values[values.length - 1]}`);
}

const quick = db.prepare("SELECT input_tokens, output_tokens FROM analyses WHERE mode = 'quick'").all();
const deep = db.prepare("SELECT input_tokens, output_tokens FROM analyses WHERE mode = 'deep'").all();
const planner = db.prepare("SELECT input_tokens, output_tokens FROM ai_events WHERE event_name = 'replication_plan_batch'").all();

printStats("Video Analysis - quick (INPUT tokens)", quick, "input_tokens");
printStats("Video Analysis - quick (OUTPUT tokens)", quick, "output_tokens");
printStats("Video Analysis - deep (INPUT tokens)", deep, "input_tokens");
printStats("Video Analysis - deep (OUTPUT tokens)", deep, "output_tokens");
printStats("Replication Planner (INPUT tokens)", planner, "input_tokens");
printStats("Replication Planner (OUTPUT tokens)", planner, "output_tokens");

db.close();