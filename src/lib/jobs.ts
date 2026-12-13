import type { JobStatus } from "./types.ts";

const transitions: Record<JobStatus, JobStatus[]> = {
  QUEUED: ["SCRAPING", "QUICK_ANALYZING", "DEEP_QUEUED", "FAILED"],
  SCRAPING: ["SCRAPE_RETRYING", "QUICK_ANALYZING", "FAILED"],
  SCRAPE_RETRYING: ["SCRAPING", "FAILED"],
  QUICK_ANALYZING: ["QUICK_COMPLETED", "FAILED"],
  QUICK_COMPLETED: ["DEEP_QUEUED", "COMPLETED"],
  DEEP_QUEUED: ["DEEP_ANALYZING", "FAILED"],
  DEEP_ANALYZING: ["COMPLETED", "FAILED"],
  COMPLETED: [],
  FAILED: ["QUEUED", "DEEP_QUEUED"]
};

export function canTransition(from: JobStatus, to: JobStatus): boolean {
  return transitions[from]?.includes(to) ?? false;
}
