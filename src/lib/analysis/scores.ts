import { clamp } from "../utils.ts";

export interface PublicMetrics { views?: number; likes?: number; comments?: number; shares?: number; followers?: number }

export function deriveRates(metrics: PublicMetrics) {
  const views = Math.max(0, metrics.views || 0);
  const rate = (value?: number) => views > 0 ? (Math.max(0, value || 0) / views) * 100 : 0;
  return {
    likeRate: rate(metrics.likes), commentRate: rate(metrics.comments), shareRate: rate(metrics.shares),
    engagementRate: rate((metrics.likes || 0) + (metrics.comments || 0) + (metrics.shares || 0)),
    viewToFollower: metrics.followers && metrics.followers > 0 ? views / metrics.followers : null
  };
}

export function publicPerformanceScore(indexes: { view: number; like: number; comment: number; share: number }, sampleSize: number) {
  const score = clamp(indexes.view, 0, 100) * 0.35 + clamp(indexes.like, 0, 100) * 0.25 + clamp(indexes.comment, 0, 100) * 0.15 + clamp(indexes.share, 0, 100) * 0.25;
  return { score: Math.round(score), label: sampleSize < 5 ? "Provisional - baseline rendah" : "Comparative public performance", sampleSize };
}
