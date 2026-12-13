export const JOB_STATUSES = [
  "QUEUED",
  "SCRAPING",
  "SCRAPE_RETRYING",
  "QUICK_ANALYZING",
  "QUICK_COMPLETED",
  "DEEP_QUEUED",
  "DEEP_ANALYZING",
  "COMPLETED",
  "FAILED"
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];
export type AnalysisMode = "quick" | "deep";
export type Confidence = "low" | "medium" | "high";
export type Funnel = "TOFU" | "MOFU" | "BOFU";
export type EvidenceStatus = "observed" | "inferred" | "requires_external_data" | "recommendation";
export type ScoreKey = "hook" | "clarity" | "angle" | "formatFit" | "storytelling" | "ctaFit";

export interface ProvidedMetrics {
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  orders: number | null;
  gmv: number | null;
}

export interface UserWinningContext {
  declaredWinning: boolean;
  metricSnapshotId: string | null;
  providedMetrics: ProvidedMetrics;
}

export interface Evidence {
  id: string;
  timestampStart: number;
  timestampEnd: number;
  source: "visual" | "speech" | "onscreen_text" | "metadata";
  status: EvidenceStatus;
  quote: string;
  supports: string;
}

export interface ScorePart {
  score: number;
  max: number;
  cause: string;
  improvement: { text: string; frameworkRefs: string[] } | null;
  example: string | null;
  evidenceIds: string[];
  confidence: Confidence;
}

export interface TimelineShot {
  startSecond: number;
  endSecond: number;
  visual: string;
  shotStructure: string;
  voiceOver: string;
  textOverlay: string;
  productPresence: string;
  transition: string;
  pacing: string;
  narrativeFunction: string;
  evidenceStatus: EvidenceStatus;
  evidenceIds: string[];
}

export type CompositingMode =
  | "native_scene"
  | "likely_green_screen"
  | "cutout_overlay"
  | "picture_in_picture"
  | "screen_recording"
  | "broll_montage"
  | "hybrid"
  | "unknown";

export interface ProductionBlueprint {
  dominantFormat: string;

  compositing: {
    mode: CompositingMode;
    confidence: Confidence;
    evidenceIds: string[];
    visualCues: string[];
  };

  visualHook: string;
  backgroundRole: string;
  subjectLayout: string;
  cameraGrammar: string;
  lighting: string;
  editingGrammar: string;
  continuityInvariants: string[];
}

export interface ProductionBlueprint {
  dominantFormat: string;
  compositing: {
    mode:
      | "native_scene"
      | "likely_green_screen"
      | "cutout_overlay"
      | "picture_in_picture"
      | "screen_recording"
      | "broll_montage"
      | "hybrid"
      | "unknown";
    confidence: Confidence;
    evidenceIds: string[];
    visualCues: string[];
  };
  visualHook: string;
  backgroundRole: string;
  subjectLayout: string;
  cameraGrammar: string;
  lighting: string;
  editingGrammar: string;
  continuityInvariants: string[];
}

export interface CreativeBrief {
  title: string;
  pattern: string;
  hook: string;
  shots: string[];
  voiceOver: string[];
  overlays: string[];
  pacing: string;
  transition: string;
  retention: string;
  cta: string;
}

export interface AnalysisResult {
  schemaVersion: "4.0.0";

  analysisMode: AnalysisMode;

  frameworkContext: {
    applied: boolean;
    frameworkVersionId: string | null;
    frameworkName: string | null;
    contractSha256: string | null;
  };

  userWinningContext: UserWinningContext;

  summary: string;

  transcript: Array<{
    start: number;
    end: number;
    text: string;
  }>;

  productionBlueprint: ProductionBlueprint;

  timeline: TimelineShot[];

  creativeAnatomy: {
    hook: { text: string; type: string; reason: string };
    funnel: { primary: Funnel; secondary: Funnel | null; reason: string; confidence: Confidence };
    format: string;
    angle: string;
    cta: string;
  };
  winningPotential: {
    verdict: "strong" | "moderate" | "limited" | "not_assessable";
    summary: string;
    positiveSignals: string[];
    supportingFactors: Array<{
      title: string;
      whyItMayContribute: string;
      evidenceIds: string[];
      confidence: Confidence;
      transferablePattern: string;
      doNotCopy: string;
      frameworkRefs: string[];
    }>;
    caveat: string;
  };
  tags: string[];
  evidence: Evidence[];
  contentScore: {
    total: number;
    rubricVersion: string;
    hook: ScorePart;
    clarity: ScorePart;
    angle: ScorePart;
    formatFit: ScorePart;
    storytelling: ScorePart;
    ctaFit: ScorePart;
  };
  frameworkAnalysis: Array<{
    constructId: string;
    constructName: string;
    findings: string;
    evidenceIds: string[];
    missingData: string[];
    evidenceStatus: EvidenceStatus;
    recommendation: string;
  }>;
  patternsToReplicate: Array<{ pattern: string; why: string; evidenceIds: string[] }>;
  briefs: CreativeBrief[];
  performanceContext: {
    usedForScore: false;
    metricSnapshotId: string | null;
    declaredWinning: boolean;
    note: string;
  };
  limitations: string[];
}

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  format: string;
  sizeBytes: number;
  fps?: number;
}
