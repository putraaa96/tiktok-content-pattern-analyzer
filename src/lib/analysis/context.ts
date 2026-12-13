import { createHash } from "node:crypto";
import type { ProvidedMetrics, UserWinningContext } from "../types.ts";

export const EMPTY_PROVIDED_METRICS: ProvidedMetrics = {
  views: null,
  likes: null,
  comments: null,
  shares: null,
  orders: null,
  gmv: null,
};

function nullableNonNegativeNumber(value: unknown, field: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`${field} harus berupa angka nol atau lebih`);
  return parsed;
}

function truthy(value: unknown): boolean {
  return value === true || value === "true" || value === "1" || value === "on";
}

export function parseUserWinningContext(source: Record<string, unknown>): UserWinningContext {
  return {
    declaredWinning: truthy(source.declaredWinning),
    metricSnapshotId: null,
    providedMetrics: {
      views: nullableNonNegativeNumber(source.views, "Views"),
      likes: nullableNonNegativeNumber(source.likes, "Likes"),
      comments: nullableNonNegativeNumber(source.comments, "Comments"),
      shares: nullableNonNegativeNumber(source.shares, "Shares"),
      orders: nullableNonNegativeNumber(source.orders, "Orders"),
      gmv: nullableNonNegativeNumber(source.gmv, "GMV"),
    },
  };
}

export function normalizeUserWinningContext(value: unknown): UserWinningContext {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const metrics = input.providedMetrics && typeof input.providedMetrics === "object"
    ? input.providedMetrics as Record<string, unknown>
    : {};
  return {
    declaredWinning: Boolean(input.declaredWinning),
    metricSnapshotId: typeof input.metricSnapshotId === "string" && input.metricSnapshotId ? input.metricSnapshotId : null,
    providedMetrics: {
      views: nullableNonNegativeNumber(metrics.views, "Views"),
      likes: nullableNonNegativeNumber(metrics.likes, "Likes"),
      comments: nullableNonNegativeNumber(metrics.comments, "Comments"),
      shares: nullableNonNegativeNumber(metrics.shares, "Shares"),
      orders: nullableNonNegativeNumber(metrics.orders, "Orders"),
      gmv: nullableNonNegativeNumber(metrics.gmv, "GMV"),
    },
  };
}

export function hasProvidedMetrics(metrics: ProvidedMetrics): boolean {
  return Object.values(metrics).some((value) => value !== null);
}

export function analysisContextSha256(context: UserWinningContext): string {
  // Snapshot id adalah identitas penyimpanan, bukan perubahan makna analisis.
  // Dua submit dengan nilai yang sama harus tetap idempoten.
  return createHash("sha256").update(JSON.stringify({
    declaredWinning: context.declaredWinning,
    providedMetrics: context.providedMetrics,
  })).digest("hex");
}
