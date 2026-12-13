import { analysisRepo } from "@/lib/db/repositories";

function csv(value: unknown): string { return `"${String(value ?? "").replaceAll('"', '""')}"`; }
export function GET() {
  const rows = analysisRepo.list(5000);
  const header = ["analysis_id", "video", "mode", "funnel", "content_score", "model", "created_at"];
  const lines = rows.map((row) => [row.id, row.original_name, row.mode, row.funnel, row.content_score, row.model, row.created_at].map(csv).join(","));
  return new Response([header.join(","), ...lines].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=analyses.csv" } });
}
