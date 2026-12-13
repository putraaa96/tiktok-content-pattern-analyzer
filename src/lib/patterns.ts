import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { id, nowIso, safeJson } from "@/lib/utils";
import { normalizeAnalysis } from "@/lib/analysis/schema";

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function refreshPatterns(): { id: string; sampleSize: number; confidence: string; patterns: unknown[] } {
  const rows = db.prepare("SELECT id,video_id,result_json,created_at FROM analyses WHERE mode='quick' ORDER BY created_at DESC").all() as Array<Record<string, unknown>>;
  if (rows.length < 5) throw new Error("Minimal lima Quick Scan diperlukan untuk membuat pattern report");
  const results = rows.map((row) => ({ row, result: normalizeAnalysis(safeJson(String(row.result_json), {})) }));
  const dimensions = ["funnel", "format", "angle"] as const;
  const patterns: unknown[] = [];
  for (const dimension of dimensions) {
    const groups = new Map<string, Array<typeof results[number]>>();
    for (const entry of results) {
      const value = dimension === "funnel" ? entry.result.creativeAnatomy.funnel.primary : entry.result.creativeAnatomy[dimension];
      if (!value) continue;
      groups.set(value, [...(groups.get(value) || []), entry]);
    }
    for (const [value, entries] of groups) {
      if (entries.length < 2) continue;
      const scores = entries.map((entry) => entry.result.contentScore?.total || 0);
      patterns.push({
        statement: `${dimension} “${value}” muncul pada ${entries.length} video`, dimension, value,
        sampleSize: entries.length, medianContentScore: median(scores),
        evidenceVideos: entries.slice(0, 5).map((entry) => ({ analysisId: entry.row.id, videoId: entry.row.video_id })),
        confidence: entries.length >= 20 ? "high" : entries.length >= 10 ? "medium" : "low"
      });
    }
  }
  const inputVersionHash = createHash("sha256").update(rows.map((row) => `${row.id}:${row.created_at}`).join("|")).digest("hex");
  const reportId = id("pat_");
  const confidence = rows.length >= 30 ? "high" : rows.length >= 10 ? "medium" : "low";
  db.prepare(`INSERT INTO pattern_reports (id,title,filters_json,result_json,sample_size,confidence,input_version_hash,created_at) VALUES (?,?,?,?,?,?,?,?)`)
    .run(reportId, `Pattern report ${new Date().toLocaleDateString("id-ID")}`, "{}", JSON.stringify(patterns), rows.length, confidence, inputVersionHash, nowIso());
  return { id: reportId, sampleSize: rows.length, confidence, patterns };
}

export function listPatterns(): Array<Record<string, unknown> & { patterns: unknown[] }> {
  return (db.prepare("SELECT * FROM pattern_reports ORDER BY created_at DESC LIMIT 20").all() as Array<Record<string, unknown>>)
    .map((row) => ({ ...row, patterns: safeJson<unknown[]>(String(row.result_json), []) }));
}
