import { z } from "zod";
import type { FrameworkContract } from "../frameworks/contracts.ts";
import type {
  AnalysisMode,
  AnalysisResult,
  Confidence,
  Evidence,
  EvidenceStatus,
  ScoreKey,
  ScorePart,
  TimelineShot,
  UserWinningContext,
} from "../types.ts";
import { clamp } from "../utils.ts";
import {
  hasProvidedMetrics,
  normalizeUserWinningContext,
} from "./context.ts";

export const ANALYSIS_RESULT_SCHEMA_VERSION = "4.0.0" as const;

export const SCORE_PARTS: ReadonlyArray<{
  key: ScoreKey;
  label: string;
  max: number;
}> = [
  { key: "hook", label: "Hook", max: 25 },
  { key: "clarity", label: "Clarity", max: 20 },
  { key: "angle", label: "Angle", max: 20 },
  { key: "formatFit", label: "Format", max: 15 },
  { key: "storytelling", label: "Story", max: 10 },
  { key: "ctaFit", label: "CTA", max: 10 },
];

const confidenceSchema = z.enum([
  "low",
  "medium",
  "high",
]);

const evidenceStatusSchema = z.enum([
  "observed",
  "inferred",
  "requires_external_data",
  "recommendation",
]);

const evidenceSourceSchema = z.enum([
  "visual",
  "speech",
  "onscreen_text",
  "metadata",
]);

const funnelSchema = z.enum([
  "TOFU",
  "MOFU",
  "BOFU",
]);

const verdictSchema = z.enum([
  "strong",
  "moderate",
  "limited",
  "not_assessable",
]);

const compositingModeSchema = z.enum([
  "native_scene",
  "likely_green_screen",
  "cutout_overlay",
  "picture_in_picture",
  "screen_recording",
  "broll_montage",
  "hybrid",
  "unknown",
]);

const productionBlueprintSchema = z.object({
  dominantFormat: z.string(),

  compositing: z.object({
    mode: compositingModeSchema,
    confidence: confidenceSchema,
    evidenceIds: z.array(z.string()),
    visualCues: z.array(z.string()),
  }).strip(),

  visualHook: z.string(),
  backgroundRole: z.string(),
  subjectLayout: z.string(),
  cameraGrammar: z.string(),
  lighting: z.string(),
  editingGrammar: z.string(),
  continuityInvariants: z.array(z.string()),
}).strip();

const scorePartAiSchema = z.object({
  score: z.number(),
  cause: z.string(),
  evidenceIds: z.array(z.string()),
  confidence: confidenceSchema,
}).strip();

const timelineShotSchema = z.object({
  startSecond: z.number(),
  endSecond: z.number(),
  visual: z.string(),
  shotStructure: z.string(),
  voiceOver: z.string(),
  textOverlay: z.string(),
  productPresence: z.string(),
  transition: z.string(),
  pacing: z.string(),
  narrativeFunction: z.string(),
  evidenceStatus: evidenceStatusSchema,
  evidenceIds: z.array(z.string()),
}).strip();

const creativeBriefSchema = z.object({
  title: z.string(),
  pattern: z.string(),
  hook: z.string(),
  shots: z.array(z.string()),
  voiceOver: z.array(z.string()),
  overlays: z.array(z.string()),
  pacing: z.string(),
  transition: z.string(),
  retention: z.string(),
  cta: z.string(),
}).strip();

export const analysisAiOutputSchema = z.object({
  summary: z.string(),

  transcript: z.array(
    z.object({
      start: z.number(),
      end: z.number(),
      text: z.string(),
    }).strip(),
  ),

  productionBlueprint: productionBlueprintSchema,

  timeline: z.array(timelineShotSchema),

  creativeAnatomy: z.object({
    hook: z.object({
      text: z.string(),
      type: z.string(),
      reason: z.string(),
    }).strip(),

    funnel: z.object({
      primary: funnelSchema,
      secondary: funnelSchema.nullable(),
      reason: z.string(),
      confidence: confidenceSchema,
    }).strip(),

    format: z.string(),
    angle: z.string(),
    cta: z.string(),
  }).strip(),

  winningPotential: z.object({
    verdict: verdictSchema,
    summary: z.string(),
    positiveSignals: z.array(z.string()),

    supportingFactors: z.array(
      z.object({
        title: z.string(),
        whyItMayContribute: z.string(),
        evidenceIds: z.array(z.string()),
        confidence: confidenceSchema,
        transferablePattern: z.string(),
        doNotCopy: z.string(),
        frameworkRefs: z.array(z.string()),
      }).strip(),
    ).min(2).max(6),

    caveat: z.string(),
  }).strip(),

  tags: z.array(z.string()),

  evidence: z.array(
    z.object({
      id: z.string(),
      timestampStart: z.number(),
      timestampEnd: z.number(),
      source: evidenceSourceSchema,
      status: evidenceStatusSchema,
      quote: z.string(),
      supports: z.string(),
    }).strip(),
  ),

  contentScore: z.object(
    Object.fromEntries(
      SCORE_PARTS.map(({ key }) => [
        key,
        scorePartAiSchema,
      ]),
    ) as Record<
      ScoreKey,
      typeof scorePartAiSchema
    >,
  ).strip(),

  frameworkAnalysis: z.array(
    z.object({
      constructId: z.string(),
      constructName: z.string(),
      findings: z.string(),
      evidenceIds: z.array(z.string()),
      missingData: z.array(z.string()),
      evidenceStatus: evidenceStatusSchema,
      recommendation: z.string(),
    }).strip(),
  ),

  patternsToReplicate: z.array(
    z.object({
      pattern: z.string(),
      why: z.string(),
      evidenceIds: z.array(z.string()),
    }).strip(),
  ).min(2).max(8),

  briefs: z.array(
    creativeBriefSchema,
  ).min(3).max(5),

  limitations: z.array(z.string()),
}).strip();

export type AnalysisAiOutput =
  z.infer<typeof analysisAiOutputSchema>;

const stringArray = {
  type: "array",
  items: {
    type: "string",
  },
} as const;

const evidenceIds = stringArray;

const confidenceJson = {
  type: "string",
  enum: [
    "low",
    "medium",
    "high",
  ],
} as const;

const scorePartJson = {
  type: "object",

  required: [
    "score",
    "cause",
    "evidenceIds",
    "confidence",
  ],

  properties: {
    score: {
      type: "number",
    },

    cause: {
      type: "string",
    },

    evidenceIds,

    confidence: confidenceJson,
  },
};

// Sengaja tanpa minItems/maxItems karena Gemini Flash-Lite
// menolak keyword tersebut. Kardinalitas tetap dipaksa melalui
// prompt, Zod, validasi semantik, dan targeted repair.
export const analysisResponseSchema:
  Record<string, unknown> = {
    type: "object",

    required: [
      "summary",
      "transcript",
      "productionBlueprint",
      "timeline",
      "creativeAnatomy",
      "winningPotential",
      "tags",
      "evidence",
      "contentScore",
      "frameworkAnalysis",
      "patternsToReplicate",
      "briefs",
      "limitations",
    ],

    properties: {
      summary: {
        type: "string",
      },

      transcript: {
        type: "array",

        items: {
          type: "object",

          required: [
            "start",
            "end",
            "text",
          ],

          properties: {
            start: {
              type: "number",
            },

            end: {
              type: "number",
            },

            text: {
              type: "string",
            },
          },
        },
      },

      productionBlueprint: {
        type: "object",

        required: [
          "dominantFormat",
          "compositing",
          "visualHook",
          "backgroundRole",
          "subjectLayout",
          "cameraGrammar",
          "lighting",
          "editingGrammar",
          "continuityInvariants",
        ],

        properties: {
          dominantFormat: {
            type: "string",
          },

          compositing: {
            type: "object",

            required: [
              "mode",
              "confidence",
              "evidenceIds",
              "visualCues",
            ],

            properties: {
              mode: {
                type: "string",

                enum: [
                  "native_scene",
                  "likely_green_screen",
                  "cutout_overlay",
                  "picture_in_picture",
                  "screen_recording",
                  "broll_montage",
                  "hybrid",
                  "unknown",
                ],
              },

              confidence: confidenceJson,

              evidenceIds,

              visualCues: stringArray,
            },
          },

          visualHook: {
            type: "string",
          },

          backgroundRole: {
            type: "string",
          },

          subjectLayout: {
            type: "string",
          },

          cameraGrammar: {
            type: "string",
          },

          lighting: {
            type: "string",
          },

          editingGrammar: {
            type: "string",
          },

          continuityInvariants:
            stringArray,
        },
      },

      timeline: {
        type: "array",

        items: {
          type: "object",

          required: [
            "startSecond",
            "endSecond",
            "visual",
            "shotStructure",
            "voiceOver",
            "textOverlay",
            "productPresence",
            "transition",
            "pacing",
            "narrativeFunction",
            "evidenceStatus",
            "evidenceIds",
          ],

          properties: {
            startSecond: {
              type: "number",
            },

            endSecond: {
              type: "number",
            },

            visual: {
              type: "string",
            },

            shotStructure: {
              type: "string",
            },

            voiceOver: {
              type: "string",
            },

            textOverlay: {
              type: "string",
            },

            productPresence: {
              type: "string",
            },

            transition: {
              type: "string",
            },

            pacing: {
              type: "string",
            },

            narrativeFunction: {
              type: "string",
            },

            evidenceStatus: {
              type: "string",

              enum: [
                "observed",
                "inferred",
                "requires_external_data",
                "recommendation",
              ],
            },

            evidenceIds,
          },
        },
      },

      creativeAnatomy: {
        type: "object",

        required: [
          "hook",
          "funnel",
          "format",
          "angle",
          "cta",
        ],

        properties: {
          hook: {
            type: "object",

            required: [
              "text",
              "type",
              "reason",
            ],

            properties: {
              text: {
                type: "string",
              },

              type: {
                type: "string",
              },

              reason: {
                type: "string",
              },
            },
          },

          funnel: {
            type: "object",

            required: [
              "primary",
              "secondary",
              "reason",
              "confidence",
            ],

            properties: {
              primary: {
                type: "string",

                enum: [
                  "TOFU",
                  "MOFU",
                  "BOFU",
                ],
              },

              secondary: {
                anyOf: [
                  {
                    type: "string",

                    enum: [
                      "TOFU",
                      "MOFU",
                      "BOFU",
                    ],
                  },

                  {
                    type: "null",
                  },
                ],
              },

              reason: {
                type: "string",
              },

              confidence:
                confidenceJson,
            },
          },

          format: {
            type: "string",
          },

          angle: {
            type: "string",
          },

          cta: {
            type: "string",
          },
        },
      },

      winningPotential: {
        type: "object",

        required: [
          "verdict",
          "summary",
          "positiveSignals",
          "supportingFactors",
          "caveat",
        ],

        properties: {
          verdict: {
            type: "string",

            enum: [
              "strong",
              "moderate",
              "limited",
              "not_assessable",
            ],
          },

          summary: {
            type: "string",
          },

          positiveSignals:
            stringArray,

          supportingFactors: {
            type: "array",

            items: {
              type: "object",

              required: [
                "title",
                "whyItMayContribute",
                "evidenceIds",
                "confidence",
                "transferablePattern",
                "doNotCopy",
                "frameworkRefs",
              ],

              properties: {
                title: {
                  type: "string",
                },

                whyItMayContribute: {
                  type: "string",
                },

                evidenceIds,

                confidence:
                  confidenceJson,

                transferablePattern: {
                  type: "string",
                },

                doNotCopy: {
                  type: "string",
                },

                frameworkRefs:
                  stringArray,
              },
            },
          },

          caveat: {
            type: "string",
          },
        },
      },

      tags: stringArray,

      evidence: {
        type: "array",

        items: {
          type: "object",

          required: [
            "id",
            "timestampStart",
            "timestampEnd",
            "source",
            "status",
            "quote",
            "supports",
          ],

          properties: {
            id: {
              type: "string",
            },

            timestampStart: {
              type: "number",
            },

            timestampEnd: {
              type: "number",
            },

            source: {
              type: "string",

              enum: [
                "visual",
                "speech",
                "onscreen_text",
                "metadata",
              ],
            },

            status: {
              type: "string",

              enum: [
                "observed",
                "inferred",
                "requires_external_data",
                "recommendation",
              ],
            },

            quote: {
              type: "string",
            },

            supports: {
              type: "string",
            },
          },
        },
      },

      contentScore: {
        type: "object",

        required: SCORE_PARTS.map(
          ({ key }) => key,
        ),

        properties:
          Object.fromEntries(
            SCORE_PARTS.map(
              ({ key }) => [
                key,
                scorePartJson,
              ],
            ),
          ),
      },

      frameworkAnalysis: {
        type: "array",

        items: {
          type: "object",

          required: [
            "constructId",
            "constructName",
            "findings",
            "evidenceIds",
            "missingData",
            "evidenceStatus",
            "recommendation",
          ],

          properties: {
            constructId: {
              type: "string",
            },

            constructName: {
              type: "string",
            },

            findings: {
              type: "string",
            },

            evidenceIds,

            missingData:
              stringArray,

            evidenceStatus: {
              type: "string",

              enum: [
                "observed",
                "inferred",
                "requires_external_data",
                "recommendation",
              ],
            },

            recommendation: {
              type: "string",
            },
          },
        },
      },

      patternsToReplicate: {
        type: "array",

        items: {
          type: "object",

          required: [
            "pattern",
            "why",
            "evidenceIds",
          ],

          properties: {
            pattern: {
              type: "string",
            },

            why: {
              type: "string",
            },

            evidenceIds,
          },
        },
      },

      briefs: {
        type: "array",

        items: {
          type: "object",

          required: [
            "title",
            "pattern",
            "hook",
            "shots",
            "voiceOver",
            "overlays",
            "pacing",
            "transition",
            "retention",
            "cta",
          ],

          properties: {
            title: {
              type: "string",
            },

            pattern: {
              type: "string",
            },

            hook: {
              type: "string",
            },

            shots: stringArray,

            voiceOver:
              stringArray,

            overlays:
              stringArray,

            pacing: {
              type: "string",
            },

            transition: {
              type: "string",
            },

            retention: {
              type: "string",
            },

            cta: {
              type: "string",
            },
          },
        },
      },

      limitations:
        stringArray,
    },
  };

function record(
  value: unknown,
): Record<string, unknown> {
  return (
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  )
    ? value as Record<string, unknown>
    : {};
}

function strings(
  value: unknown,
  limit: number,
): string[] {
  return Array.isArray(value)
    ? value
        .map(String)
        .map((item) =>
          item.trim()
        )
        .filter(Boolean)
        .slice(0, limit)
    : [];
}

function confidence(
  value: unknown,
): Confidence {
  return [
    "low",
    "medium",
    "high",
  ].includes(String(value))
    ? String(value) as Confidence
    : "low";
}

function evidenceStatus(
  value: unknown,
): EvidenceStatus {
  return [
    "observed",
    "inferred",
    "requires_external_data",
    "recommendation",
  ].includes(String(value))
    ? String(value) as EvidenceStatus
    : "inferred";
}

function compositingMode(
  value: unknown,
): AnalysisResult[
  "productionBlueprint"
][
  "compositing"
][
  "mode"
] {
  const normalized =
    String(value || "");

  const allowedModes:
    Array<
      AnalysisResult[
        "productionBlueprint"
      ][
        "compositing"
      ][
        "mode"
      ]
    > = [
      "native_scene",
      "likely_green_screen",
      "cutout_overlay",
      "picture_in_picture",
      "screen_recording",
      "broll_montage",
      "hybrid",
      "unknown",
    ];

  return allowedModes.includes(
    normalized as AnalysisResult[
      "productionBlueprint"
    ][
      "compositing"
    ][
      "mode"
    ],
  )
    ? normalized as AnalysisResult[
        "productionBlueprint"
      ][
        "compositing"
      ][
        "mode"
      ]
    : "unknown";
}

function normalizeProductionBlueprint(
  value: unknown,
): AnalysisResult[
  "productionBlueprint"
] {
  const blueprint =
    record(value);

  const compositing =
    record(
      blueprint.compositing,
    );

  return {
    dominantFormat:
      String(
        blueprint
          .dominantFormat ||
        "Format produksi belum teridentifikasi",
      ),

    compositing: {
      mode:
        compositingMode(
          compositing.mode,
        ),

      confidence:
        confidence(
          compositing
            .confidence,
        ),

      evidenceIds:
        strings(
          compositing
            .evidenceIds,
          30,
        ),

      visualCues:
        strings(
          compositing
            .visualCues,
          20,
        ),
    },

    visualHook:
      String(
        blueprint.visualHook ||
        "Visual hook belum teridentifikasi",
      ),

    backgroundRole:
      String(
        blueprint
          .backgroundRole ||
        "Fungsi background belum teridentifikasi",
      ),

    subjectLayout:
      String(
        blueprint
          .subjectLayout ||
        "Posisi subjek belum teridentifikasi",
      ),

    cameraGrammar:
      String(
        blueprint
          .cameraGrammar ||
        "Pola kamera belum teridentifikasi",
      ),

    lighting:
      String(
        blueprint.lighting ||
        "Pencahayaan belum teridentifikasi",
      ),

    editingGrammar:
      String(
        blueprint
          .editingGrammar ||
        "Pola editing belum teridentifikasi",
      ),

    continuityInvariants:
      strings(
        blueprint
          .continuityInvariants,
        30,
      ),
  };
}

function normalizeEvidence(
  value: unknown,
  index: number,
): Evidence {
  const item =
    record(value);

  const source = [
    "visual",
    "speech",
    "onscreen_text",
    "metadata",
  ].includes(
    String(item.source),
  )
    ? String(
        item.source,
      ) as Evidence["source"]
    : "visual";

  const start =
    Math.max(
      0,
      Number(
        item.timestampStart,
      ) || 0,
    );

  const end =
    Math.max(
      start,
      Number(
        item.timestampEnd,
      ) || start,
    );

  return {
    id:
      String(
        item.id ||
        `e${index + 1}`,
      ),

    timestampStart:
      start,

    timestampEnd:
      end,

    source,

    status:
      evidenceStatus(
        item.status ||
        "observed",
      ),

    quote:
      String(
        item.quote || "",
      ),

    supports:
      String(
        item.supports || "",
      ),
  };
}

function normalizeTimelineShot(
  value: unknown,
  index: number,
): TimelineShot {
  const item =
    record(value);

  const start =
    Math.max(
      0,
      Number(
        item.startSecond,
      ) || 0,
    );

  const end =
    Math.max(
      start,
      Number(
        item.endSecond,
      ) || start,
    );

  return {
    startSecond:
      start,

    endSecond:
      end,

    visual:
      String(
        item.visual || "",
      ),

    shotStructure:
      String(
        item.shotStructure ||
        "",
      ),

    voiceOver:
      String(
        item.voiceOver ||
        "",
      ),

    textOverlay:
      String(
        item.textOverlay ||
        "",
      ),

    productPresence:
      String(
        item.productPresence ||
        "Tidak teridentifikasi",
      ),

    transition:
      String(
        item.transition ||
        "",
      ),

    pacing:
      String(
        item.pacing || "",
      ),

    narrativeFunction:
      String(
        item.narrativeFunction ||
        `Segmen ${index + 1}`,
      ),

    evidenceStatus:
      evidenceStatus(
        item.evidenceStatus ||
        "observed",
      ),

    evidenceIds:
      strings(
        item.evidenceIds,
        30,
      ),
  };
}

function normalizePart(
  value: unknown,
  max: number,
): ScorePart {
  const item =
    record(value);

  const oldReason =
    item.reason;

  const improvement =
    record(
      item.improvement,
    );

  return {
    score:
      Math.round(
        clamp(
          Number(
            item.score,
          ) || 0,
          0,
          max,
        ),
      ),

    max,

    cause:
      String(
        item.cause ||
        oldReason ||
        "Belum ada penyebab yang dapat disimpulkan.",
      ),

    improvement:
      typeof improvement.text ===
        "string" &&
      improvement.text.trim()
        ? {
            text:
              improvement.text,

            frameworkRefs:
              strings(
                improvement
                  .frameworkRefs,
                30,
              ),
          }
        : null,

    example:
      typeof item.example ===
        "string" &&
      item.example.trim()
        ? item.example
        : null,

    evidenceIds:
      strings(
        item.evidenceIds,
        30,
      ),

    confidence:
      confidence(
        item.confidence,
      ),
  };
}

export function normalizeAnalysis(
  raw: unknown,

  options?: {
    mode?: AnalysisMode;
    frameworkVersionId?: string | null;
    frameworkName?: string | null;
    frameworkContractSha256?: string | null;
    frameworkContract?: FrameworkContract | null;
    userWinningContext?: UserWinningContext;
  },
): AnalysisResult {
  const data =
    record(raw);

  const oldFunnel =
    record(data.funnel);

  const oldHook =
    record(data.hook);

  const creative =
    record(
      data.creativeAnatomy,
    );

  const hook =
    Object.keys(
      record(creative.hook),
    ).length
      ? record(creative.hook)
      : oldHook;

  const funnel =
    Object.keys(
      record(
        creative.funnel,
      ),
    ).length
      ? record(
          creative.funnel,
        )
      : oldFunnel;

  const score =
    record(
      data.contentScore,
    );

  const parts =
    Object.fromEntries(
      SCORE_PARTS.map(
        ({
          key,
          max,
        }) => [
          key,
          normalizePart(
            score[key],
            max,
          ),
        ],
      ),
    ) as Record<
      ScoreKey,
      ScorePart
    >;

  const total =
    SCORE_PARTS.reduce(
      (
        sum,
        { key },
      ) =>
        sum +
        parts[key].score,
      0,
    );

  const primary =
    [
      "TOFU",
      "MOFU",
      "BOFU",
    ].includes(
      String(
        funnel.primary,
      ),
    )
      ? String(
          funnel.primary,
        ) as
          | "TOFU"
          | "MOFU"
          | "BOFU"
      : "TOFU";

  const secondary =
    [
      "TOFU",
      "MOFU",
      "BOFU",
    ].includes(
      String(
        funnel.secondary,
      ),
    )
      ? String(
          funnel.secondary,
        ) as
          | "TOFU"
          | "MOFU"
          | "BOFU"
      : null;

  const frameworkContract =
    options
      ?.frameworkContract ||
    null;

  const frameworkVersionId =
    options
      ?.frameworkVersionId ||
    null;

  const rawWinning =
    record(
      data.winningPotential,
    );

  const userWinningContext =
    options
      ?.userWinningContext
      ? normalizeUserWinningContext(
          options
            .userWinningContext,
        )
      : normalizeUserWinningContext(
          data.userWinningContext,
        );

  const rawFactors =
    Array.isArray(
      rawWinning
        .supportingFactors,
    )
      ? rawWinning
          .supportingFactors
      : [];

  const evidence =
    Array.isArray(
      data.evidence,
    )
      ? data.evidence
          .slice(0, 100)
          .map(
            normalizeEvidence,
          )
      : [];

  const rawFrameworkAnalysis =
    Array.isArray(
      data.frameworkAnalysis,
    )
      ? data
          .frameworkAnalysis
          .map(record)
      : [];

  const frameworkAnalysis =
    frameworkContract
      ? frameworkContract
          .constructs
          .map(
            (construct) => {
              const found =
                rawFrameworkAnalysis
                  .find(
                    (
                      item,
                    ) =>
                      String(
                        item
                          .constructId,
                      ) ===
                      construct.id,
                  ) || {};

              return {
                constructId:
                  construct.id,

                constructName:
                  construct.name,

                findings:
                  String(
                    found.findings ||
                    "Belum ada temuan yang dapat dipastikan.",
                  ),

                evidenceIds:
                  strings(
                    found
                      .evidenceIds,
                    30,
                  ),

                missingData:
                  strings(
                    found
                      .missingData,
                    30,
                  ),

                evidenceStatus:
                  evidenceStatus(
                    found
                      .evidenceStatus,
                  ),

                recommendation:
                  String(
                    found
                      .recommendation ||
                    "Perlu evaluasi lanjutan.",
                  ),
              };
            },
          )
      : [];

  const oldPerformanceReasons =
    strings(
      data.performanceReasons,
      10,
    );

  const supportingFactors =
    rawFactors.length
      ? rawFactors
          .slice(0, 12)
          .map(
            (value) => {
              const item =
                record(value);

              return {
                title:
                  String(
                    item.title ||
                    "Faktor kreatif",
                  ),

                whyItMayContribute:
                  String(
                    item
                      .whyItMayContribute ||
                    "Dapat mendukung respons audiens, tetapi belum membuktikan performa.",
                  ),

                evidenceIds:
                  strings(
                    item
                      .evidenceIds,
                    30,
                  ),

                confidence:
                  confidence(
                    item.confidence,
                  ),

                transferablePattern:
                  String(
                    item
                      .transferablePattern ||
                    "Pertahankan pola kreatif yang relevan.",
                  ),

                doNotCopy:
                  String(
                    item
                      .doNotCopy ||
                    "Jangan menyalin identitas kreator.",
                  ),

                frameworkRefs:
                  frameworkContract
                    ? strings(
                        item
                          .frameworkRefs,
                        30,
                      )
                    : [],
              };
            },
          )
      : oldPerformanceReasons
          .map(
            (reason) => ({
              title:
                "Sinyal kreatif",

              whyItMayContribute:
                reason,

              evidenceIds: [],

              confidence:
                "low" as const,

              transferablePattern:
                reason,

              doNotCopy:
                "Jangan menyalin identitas kreator.",

              frameworkRefs: [],
            }),
          );

  const declaredWinning =
    userWinningContext
      .declaredWinning;

  const metricsPresent =
    hasProvidedMetrics(
      userWinningContext
        .providedMetrics,
    );

  const rawVerdict =
    String(
      rawWinning.verdict,
    );

  const verdict =
    [
      "strong",
      "moderate",
      "limited",
      "not_assessable",
    ].includes(rawVerdict)
      ? rawVerdict as AnalysisResult[
          "winningPotential"
        ][
          "verdict"
        ]
      : "not_assessable";

  const note =
    declaredWinning
      ? metricsPresent
        ? "Deklarasi winning dan metrik manual dipakai sebagai konteks narasi, tidak masuk Content Score."
        : "Deklarasi winning dipakai sebagai konteks tanpa angka metrik dan tidak masuk Content Score."
      : "Tidak ada deklarasi winning; penilaian membahas potensi kreatif, bukan performa aktual.";

  return {
    schemaVersion:
      ANALYSIS_RESULT_SCHEMA_VERSION,

    analysisMode:
      options?.mode ||
      (
        data.analysisMode ===
        "deep"
          ? "deep"
          : "quick"
      ),

    frameworkContext: {
      applied:
        Boolean(
          frameworkContract &&
          frameworkVersionId,
        ),

      frameworkVersionId:
        frameworkContract
          ? frameworkVersionId
          : null,

      frameworkName:
        frameworkContract
          ? options
              ?.frameworkName ||
            frameworkContract
              .identity.name
          : null,

      contractSha256:
        frameworkContract
          ? options
              ?.frameworkContractSha256 ||
            null
          : null,
    },

    userWinningContext,

    summary:
      String(
        data.summary ||
        "Analisis belum menghasilkan ringkasan.",
      ),

    transcript:
      Array.isArray(
        data.transcript,
      )
        ? data.transcript
            .slice(0, 300)
            .map(
              (value) => {
                const item =
                  record(value);

                return {
                  start:
                    Math.max(
                      0,
                      Number(
                        item.start,
                      ) || 0,
                    ),

                  end:
                    Math.max(
                      0,
                      Number(
                        item.end,
                      ) || 0,
                    ),

                  text:
                    String(
                      item.text ||
                      "",
                    ),
                };
              },
            )
        : [],

    productionBlueprint:
      normalizeProductionBlueprint(
        data.productionBlueprint,
      ),

    timeline:
      Array.isArray(
        data.timeline,
      )
        ? data.timeline
            .slice(0, 60)
            .map(
              normalizeTimelineShot,
            )
        : [],

    creativeAnatomy: {
      hook: {
        text:
          String(
            hook.text || "",
          ),

        type:
          String(
            hook.type ||
            "unknown",
          ),

        reason:
          String(
            hook.reason ||
            "",
          ),
      },

      funnel: {
        primary,
        secondary,

        reason:
          String(
            funnel.reason ||
            "",
          ),

        confidence:
          confidence(
            funnel.confidence,
          ),
      },

      format:
        String(
          creative.format ||
          data.format ||
          "unknown",
        ),

      angle:
        String(
          creative.angle ||
          data.angle ||
          "unknown",
        ),

      cta:
        String(
          creative.cta ||
          data.cta ||
          "Tidak teridentifikasi",
        ),
    },

    winningPotential: {
      verdict,

      summary:
        String(
          rawWinning.summary ||
          (
            declaredWinning
              ? "Video ditandai winning oleh pengguna; faktor kreatif berikut mungkin ikut berkontribusi."
              : "Potensi dibahas dari sinyal kreatif; performa aktual tidak tersedia."
          ),
        ),

      positiveSignals:
        strings(
          rawWinning
            .positiveSignals,
          20,
        ),

      supportingFactors,

      caveat:
        String(
          rawWinning.caveat ||
          "Analisis kreatif bukan bukti bahwa video memiliki performa winning.",
        ),
    },

    tags:
      strings(
        data.tags,
        30,
      ),

    evidence,

    contentScore: {
      total,
      rubricVersion:
        "2.0.0",
      ...parts,
    },

    frameworkAnalysis,

    patternsToReplicate:
      Array.isArray(
        data.patternsToReplicate,
      )
        ? data
            .patternsToReplicate
            .slice(0, 20)
            .map(
              (value) => {
                const item =
                  record(value);

                return {
                  pattern:
                    String(
                      item.pattern ||
                      "",
                    ),

                  why:
                    String(
                      item.why ||
                      "",
                    ),

                  evidenceIds:
                    strings(
                      item
                        .evidenceIds,
                      30,
                    ),
                };
              },
            )
        : [],

    briefs:
      Array.isArray(
        data.briefs,
      )
        ? data.briefs
            .slice(0, 5)
            .map(
              (
                value,
                index,
              ) => {
                const item =
                  record(value);

                return {
                  title:
                    String(
                      item.title ||
                      `Konsep ${index + 1}`,
                    ),

                  pattern:
                    String(
                      item.pattern ||
                      "",
                    ),

                  hook:
                    String(
                      item.hook ||
                      "",
                    ),

                  shots:
                    strings(
                      item.shots,
                      30,
                    ),

                  voiceOver:
                    strings(
                      item
                        .voiceOver,
                      30,
                    ),

                  overlays:
                    strings(
                      item.overlays,
                      30,
                    ),

                  pacing:
                    String(
                      item.pacing ||
                      "",
                    ),

                  transition:
                    String(
                      item
                        .transition ||
                      "",
                    ),

                  retention:
                    String(
                      item.retention ||
                      "",
                    ),

                  cta:
                    String(
                      item.cta ||
                      "",
                    ),
                };
              },
            )
        : [],

    performanceContext: {
      usedForScore: false,

      metricSnapshotId:
        userWinningContext
          .metricSnapshotId,

      declaredWinning,

      note,
    },

    limitations:
      strings(
        data.limitations,
        30,
      ).length
        ? strings(
            data.limitations,
            30,
          )
        : [
            "Tidak ada data performa aktual yang diverifikasi oleh sistem.",
          ],
  };
}

function collectReferenceErrors(
  ids: string[],
  evidenceIdsSet: Set<string>,
  label: string,
): string[] {
  const errors:
    string[] = [];

  for (
    const id
    of ids
  ) {
    if (
      !evidenceIdsSet
        .has(id)
    ) {
      errors.push(
        `${label} merujuk evidenceId yang tidak tersedia: ${id}`,
      );
    }
  }

  return errors;
}

export function validateAnalysisOutput(
  raw: unknown,

  options: {
    frameworkContract:
      FrameworkContract | null;

    userWinningContext:
      UserWinningContext;

    mode?: AnalysisMode;
  },
): string[] {
  const parsed =
    analysisAiOutputSchema
      .safeParse(raw);

  if (!parsed.success) {
    return parsed.error
      .issues
      .map(
        (issue) =>
          `${
            issue.path.join(".") ||
            "output"
          }: ${issue.message}`,
      );
  }

  const data =
    parsed.data;

  const errors:
    string[] = [];

  const evidenceIdsSet =
    new Set<string>();

  for (
    const evidence
    of data.evidence
  ) {
    if (
      !evidence.id.trim()
    ) {
      errors.push(
        "Setiap evidence wajib memiliki id",
      );
    }

    if (
      evidenceIdsSet
        .has(evidence.id)
    ) {
      errors.push(
        `Evidence id duplikat: ${evidence.id}`,
      );
    }

    evidenceIdsSet.add(
      evidence.id,
    );
  }

  errors.push(
    ...collectReferenceErrors(
      data
        .productionBlueprint
        .compositing
        .evidenceIds,

      evidenceIdsSet,

      "productionBlueprint.compositing",
    ),
  );

  if (
    !data
      .productionBlueprint
      .dominantFormat
      .trim()
  ) {
    errors.push(
      "productionBlueprint.dominantFormat wajib diisi",
    );
  }

  if (
    !data
      .productionBlueprint
      .visualHook
      .trim()
  ) {
    errors.push(
      "productionBlueprint.visualHook wajib diisi",
    );
  }

  if (
    !data
      .productionBlueprint
      .backgroundRole
      .trim()
  ) {
    errors.push(
      "productionBlueprint.backgroundRole wajib diisi",
    );
  }

  if (
    !data
      .productionBlueprint
      .subjectLayout
      .trim()
  ) {
    errors.push(
      "productionBlueprint.subjectLayout wajib diisi",
    );
  }

  if (
    !data
      .productionBlueprint
      .cameraGrammar
      .trim()
  ) {
    errors.push(
      "productionBlueprint.cameraGrammar wajib diisi",
    );
  }

  if (
    !data
      .productionBlueprint
      .lighting
      .trim()
  ) {
    errors.push(
      "productionBlueprint.lighting wajib diisi",
    );
  }

  if (
    !data
      .productionBlueprint
      .editingGrammar
      .trim()
  ) {
    errors.push(
      "productionBlueprint.editingGrammar wajib diisi",
    );
  }

  if (
    data
      .productionBlueprint
      .compositing
      .mode !== "unknown" &&
    data
      .productionBlueprint
      .compositing
      .evidenceIds
      .length === 0
  ) {
    errors.push(
      "productionBlueprint.compositing.evidenceIds wajib diisi ketika mode compositing bukan unknown",
    );
  }

  if (
    data
      .productionBlueprint
      .compositing
      .mode !== "unknown" &&
    data
      .productionBlueprint
      .compositing
      .visualCues
      .length === 0
  ) {
    errors.push(
      "productionBlueprint.compositing.visualCues wajib diisi ketika mode compositing bukan unknown",
    );
  }

  for (
    const {
      key,
      max,
    }
    of SCORE_PARTS
  ) {
    const part =
      data.contentScore[key];

    if (
      part.score < 0 ||
      part.score > max
    ) {
      errors.push(
        `contentScore.${key}.score harus 0-${max}`,
      );
    }

    errors.push(
      ...collectReferenceErrors(
        part.evidenceIds,
        evidenceIdsSet,
        `contentScore.${key}`,
      ),
    );

    if (
      part.evidenceIds
        .some(
          (id) =>
            data.evidence
              .find(
                (item) =>
                  item.id === id,
              )
              ?.status ===
            "requires_external_data",
        )
    ) {
      errors.push(
        `contentScore.${key} tidak boleh didukung evidence requires_external_data`,
      );
    }
  }

  data
    .winningPotential
    .supportingFactors
    .forEach(
      (
        factor,
        index,
      ) => {
        errors.push(
          ...collectReferenceErrors(
            factor
              .evidenceIds,

            evidenceIdsSet,

            `supportingFactors[${index}]`,
          ),
        );
      },
    );

  if (
    data.timeline.length ===
    0
  ) {
    errors.push(
      "timeline wajib berisi sedikitnya satu shot",
    );
  }

  let previousEndSecond =
    -1;

  data.timeline.forEach(
    (
      shot,
      index,
    ) => {
      if (
        shot.endSecond <=
        shot.startSecond
      ) {
        errors.push(
          `timeline[${index}] endSecond harus lebih besar dari startSecond`,
        );
      }

      if (
        shot.startSecond <
        previousEndSecond
      ) {
        errors.push(
          `timeline[${index}] tumpang tindih atau tidak berurutan dengan shot sebelumnya`,
        );
      }

      previousEndSecond =
        shot.endSecond;

      errors.push(
        ...collectReferenceErrors(
          shot.evidenceIds,
          evidenceIdsSet,
          `timeline[${index}]`,
        ),
      );
    },
  );

  data
    .patternsToReplicate
    .forEach(
      (
        pattern,
        index,
      ) => {
        errors.push(
          ...collectReferenceErrors(
            pattern
              .evidenceIds,

            evidenceIdsSet,

            `patternsToReplicate[${index}]`,
          ),
        );
      },
    );

  if (
    options.frameworkContract
  ) {
    const expectedIds =
      options
        .frameworkContract
        .constructs
        .map(
          (item) =>
            item.id,
        );

    const actualIds =
      data
        .frameworkAnalysis
        .map(
          (item) =>
            item.constructId,
        );

    if (
      JSON.stringify(
        expectedIds,
      ) !==
      JSON.stringify(
        actualIds,
      )
    ) {
      errors.push(
        `frameworkAnalysis wajib tepat ${expectedIds.length} entri dengan urutan constructId: ${expectedIds.join(", ")}`,
      );
    }

    const validRefs =
      new Set(
        expectedIds,
      );

    data
      .winningPotential
      .supportingFactors
      .forEach(
        (
          factor,
          index,
        ) => {
          if (
            factor
              .frameworkRefs
              .length === 0
          ) {
            errors.push(
              `supportingFactors[${index}].frameworkRefs wajib terisi`,
            );
          }

          for (
            const ref
            of factor
              .frameworkRefs
          ) {
            if (
              !validRefs
                .has(ref)
            ) {
              errors.push(
                `frameworkRefs tidak dikenal: ${ref}`,
              );
            }
          }
        },
      );
  } else {
    if (
      data
        .frameworkAnalysis
        .length !== 0
    ) {
      errors.push(
        "frameworkAnalysis wajib [] saat tanpa framework",
      );
    }

    data
      .winningPotential
      .supportingFactors
      .forEach(
        (
          factor,
          index,
        ) => {
          if (
            factor
              .frameworkRefs
              .length !== 0
          ) {
            errors.push(
              `supportingFactors[${index}].frameworkRefs wajib [] saat tanpa framework`,
            );
          }
        },
      );
  }

  data
    .frameworkAnalysis
    .forEach(
      (
        item,
        index,
      ) => {
        errors.push(
          ...collectReferenceErrors(
            item.evidenceIds,
            evidenceIdsSet,
            `frameworkAnalysis[${index}]`,
          ),
        );
      },
    );

  if (
    data.briefs.length < 3 ||
    data.briefs.length > 5
  ) {
    errors.push(
      "briefs wajib berjumlah 3 sampai 5",
    );
  }

  const expectedBriefs =
    options.mode ===
    "quick"
      ? 3
      : options.mode ===
        "deep"
        ? 5
        : null;

  if (
    expectedBriefs !==
      null &&
    data.briefs.length !==
      expectedBriefs
  ) {
    errors.push(
      `briefs wajib tepat ${expectedBriefs} untuk mode ${options.mode}`,
    );
  }

  if (
    options
      .userWinningContext
      .declaredWinning &&
    !hasProvidedMetrics(
      options
        .userWinningContext
        .providedMetrics,
    )
  ) {
    const winningNarrative =
      JSON.stringify({
        summary:
          data
            .winningPotential
            .summary,

        positiveSignals:
          data
            .winningPotential
            .positiveSignals,

        factors:
          data
            .winningPotential
            .supportingFactors
            .map(
              (factor) => ({
                title:
                  factor.title,

                whyItMayContribute:
                  factor
                    .whyItMayContribute,

                transferablePattern:
                  factor
                    .transferablePattern,

                doNotCopy:
                  factor
                    .doNotCopy,
              }),
            ),

        caveat:
          data
            .winningPotential
            .caveat,
      });

    if (
      /\d/.test(
        winningNarrative,
      )
    ) {
      errors.push(
        "winningPotential tidak boleh menyebut angka ketika tidak ada metrik manual",
      );
    }
  }

  return errors;
}