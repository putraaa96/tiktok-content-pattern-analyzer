import { createHash } from "node:crypto";
import { z } from "zod";

export const FRAMEWORK_CONTRACT_SCHEMA_VERSION = "1.0.0" as const;
export const FRAMEWORK_EVIDENCE_LABELS = [
  "observed",
  "inferred",
  "requires_external_data",
  "recommendation",
] as const;

const shortText = z.string().trim().min(1).max(500);
const longText = z.string().trim().min(1).max(4_000);
const pageList = z.array(z.number().int().positive()).max(100).default([]);

const rawConstructSchema = z.object({
  id: shortText,
  name: shortText,
  aliases: z.array(shortText).max(20).default([]),
  definition: longText,
  role: longText,
  sequenceOrder: z.number().int().positive().optional(),
  analysisQuestions: z.array(shortText).max(30).default([]),
  observableEvidence: z.array(shortText).max(30).default([]),
  requiredInputs: z.array(z.enum([
    "video", "audio", "onscreen_text", "metadata", "external_data", "other",
  ])).max(20).default([]),
  outputFields: z.array(shortText).max(30).default([]),
  sourcePages: pageList,
}).strip();

const rawRelationshipSchema = z.object({
  fromConstructId: shortText,
  toConstructId: shortText,
  type: z.enum(["precedes", "influences", "contains", "compares", "measures", "supports", "other"]),
  explanation: longText,
  sourcePages: pageList,
}).strip();

const rawEvidenceRuleSchema = z.object({
  label: z.enum(FRAMEWORK_EVIDENCE_LABELS),
  definition: longText,
  allowedWhen: z.array(shortText).max(20).default([]),
}).strip();

const rawFrameworkContractSchema = z.object({
  schemaVersion: z.string().optional(),
  identity: z.object({
    name: shortText,
    versionLabel: shortText.default("1"),
    type: z.enum(["sequential", "categorical", "scoring", "causal", "hybrid"]),
    purpose: longText,
    suitableFor: z.array(shortText).max(30).default([]),
    unsuitableFor: z.array(shortText).max(30).default([]),
  }).strip(),
  constructs: z.array(rawConstructSchema).min(1).max(30),
  relationships: z.array(rawRelationshipSchema).max(100).default([]),
  evidenceRules: z.array(rawEvidenceRuleSchema).max(20).default([]),
  videoAnalysisContract: z.object({
    requiredVideoInputs: z.array(shortText).max(30).default([]),
    requiredExternalInputs: z.array(shortText).max(30).default([]),
    timelineFields: z.array(shortText).max(30).default([]),
    overallOutputSections: z.array(shortText).max(30).default([]),
  }).strip(),
  limitations: z.array(longText).max(30).default([]),
  ambiguities: z.array(z.object({ issue: longText, sourcePages: pageList }).strip()).max(30).default([]),
  sourceSummary: z.object({
    pagesUsed: pageList,
    pagesIgnored: pageList,
    notes: z.string().trim().max(4_000).default(""),
  }).strip(),
}).strip();

export const frameworkContractSchema = rawFrameworkContractSchema.extend({
  schemaVersion: z.literal(FRAMEWORK_CONTRACT_SCHEMA_VERSION),
  constructs: z.array(rawConstructSchema.extend({
    sequenceOrder: z.number().int().min(1).max(30),
    analysisQuestions: z.array(shortText).min(1).max(30),
    observableEvidence: z.array(shortText).min(1).max(30),
  })).min(1).max(30),
});

export type FrameworkContract = z.infer<typeof frameworkContractSchema>;

const defaultEvidenceRules: Record<(typeof FRAMEWORK_EVIDENCE_LABELS)[number], { definition: string; allowedWhen: string[] }> = {
  observed: {
    definition: "Fakta yang langsung terlihat atau terdengar pada video atau sumber yang tersedia.",
    allowedWhen: ["Ada bukti visual, audio, teks layar, atau metadata yang dapat ditunjuk."],
  },
  inferred: {
    definition: "Interpretasi yang masuk akal dari bukti, tetapi tidak dinyatakan secara langsung.",
    allowedWhen: ["Inferensi diberi alasan dan tidak ditulis sebagai fakta pasti."],
  },
  requires_external_data: {
    definition: "Kesimpulan memerlukan metrik performa, data produk, atau sumber di luar video.",
    allowedWhen: ["Bukti yang dibutuhkan tidak tersedia pada video atau input pengguna."],
  },
  recommendation: {
    definition: "Saran perubahan untuk percobaan berikutnya, bukan deskripsi fakta saat ini.",
    allowedWhen: ["Saran dipisahkan dari temuan dan tidak mengarang klaim produk."],
  },
};

function stableSnakeCase(value: string): string {
  const normalized = value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return (normalized || "construct").slice(0, 80);
}

function assertPages(pages: number[], pageCount: number | null, field: string): void {
  if (pageCount === null) {
    if (pages.length > 0) throw new Error(`${field} harus kosong untuk sumber paste teks`);
    return;
  }
  const invalid = pages.find((page) => page > pageCount);
  if (invalid !== undefined) throw new Error(`${field} merujuk halaman ${invalid}, di luar rentang 1-${pageCount}`);
}

export function normalizeFrameworkContract(input: unknown, options: {
  frameworkName: string;
  pageCount: number | null;
  versionLabel?: string;
}): FrameworkContract {
  const raw = rawFrameworkContractSchema.parse(input);
  const idMap = new Map<string, string>();
  const usedIds = new Set<string>();

  const constructs = raw.constructs.map((construct, originalIndex) => {
    const normalizedId = stableSnakeCase(construct.id || construct.name);
    if (usedIds.has(normalizedId)) throw new Error(`Construct id duplikat setelah normalisasi: ${normalizedId}`);
    usedIds.add(normalizedId);
    idMap.set(construct.id, normalizedId);
    assertPages(construct.sourcePages, options.pageCount, `constructs[${originalIndex}].sourcePages`);
    return { ...construct, id: normalizedId, _originalIndex: originalIndex };
  }).sort((a, b) => (a.sequenceOrder ?? a._originalIndex + 1) - (b.sequenceOrder ?? b._originalIndex + 1));

  const orderedConstructs = constructs.map((construct, index) => ({
    id: construct.id,
    name: construct.name,
    aliases: construct.aliases,
    definition: construct.definition,
    role: construct.role,
    sequenceOrder: index + 1,
    analysisQuestions: construct.analysisQuestions,
    observableEvidence: construct.observableEvidence,
    requiredInputs: construct.requiredInputs,
    outputFields: construct.outputFields,
    sourcePages: construct.sourcePages,
  }));

  const relationships = raw.relationships.map((relationship, index) => {
    const fromConstructId = idMap.get(relationship.fromConstructId) || stableSnakeCase(relationship.fromConstructId);
    const toConstructId = idMap.get(relationship.toConstructId) || stableSnakeCase(relationship.toConstructId);
    if (!usedIds.has(fromConstructId) || !usedIds.has(toConstructId)) {
      throw new Error(`relationships[${index}] menunjuk construct id yang tidak tersedia`);
    }
    assertPages(relationship.sourcePages, options.pageCount, `relationships[${index}].sourcePages`);
    return { ...relationship, fromConstructId, toConstructId };
  });

  const suppliedRules = new Map(raw.evidenceRules.map((rule) => [rule.label, rule]));
  const evidenceRules = FRAMEWORK_EVIDENCE_LABELS.map((label) => suppliedRules.get(label) || ({
    label,
    ...defaultEvidenceRules[label],
  }));

  raw.ambiguities.forEach((item, index) => assertPages(item.sourcePages, options.pageCount, `ambiguities[${index}].sourcePages`));
  assertPages(raw.sourceSummary.pagesUsed, options.pageCount, "sourceSummary.pagesUsed");
  assertPages(raw.sourceSummary.pagesIgnored, options.pageCount, "sourceSummary.pagesIgnored");

  return frameworkContractSchema.parse({
    ...raw,
    schemaVersion: FRAMEWORK_CONTRACT_SCHEMA_VERSION,
    identity: {
      ...raw.identity,
      name: options.frameworkName.trim(),
      versionLabel: options.versionLabel?.trim() || raw.identity.versionLabel || "1",
    },
    constructs: orderedConstructs,
    relationships,
    evidenceRules,
  });
}

export function frameworkContractSha256(contract: FrameworkContract): string {
  return createHash("sha256").update(JSON.stringify(contract)).digest("hex");
}

// Subset JSON Schema yang kompatibel dengan Gemini structured output. Validasi
// lengkap dan aturan referensial tetap dijalankan kembali oleh Zod di server.
export const frameworkContractResponseSchema: Record<string, unknown> = {
  type: "object",
  required: ["identity", "constructs", "relationships", "evidenceRules", "videoAnalysisContract", "limitations", "ambiguities", "sourceSummary"],
  properties: {
    identity: {
      type: "object",
      required: ["name", "versionLabel", "type", "purpose", "suitableFor", "unsuitableFor"],
      properties: {
        name: { type: "string" }, versionLabel: { type: "string" },
        type: { type: "string", enum: ["sequential", "categorical", "scoring", "causal", "hybrid"] },
        purpose: { type: "string" }, suitableFor: { type: "array", items: { type: "string" } },
        unsuitableFor: { type: "array", items: { type: "string" } },
      },
    },
    constructs: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "name", "definition", "role", "sequenceOrder", "analysisQuestions", "observableEvidence", "requiredInputs", "outputFields", "sourcePages"],
        properties: {
          id: { type: "string" }, name: { type: "string" }, aliases: { type: "array", items: { type: "string" } },
          definition: { type: "string" }, role: { type: "string" },
          sequenceOrder: { type: "integer" }, analysisQuestions: { type: "array", items: { type: "string" } },
          observableEvidence: { type: "array", items: { type: "string" } },
          requiredInputs: { type: "array", items: { type: "string", enum: ["video", "audio", "onscreen_text", "metadata", "external_data", "other"] } },
          outputFields: { type: "array", items: { type: "string" } }, sourcePages: { type: "array", items: { type: "integer" } },
        },
      },
    },
    relationships: {
      type: "array",
      items: {
        type: "object",
        required: ["fromConstructId", "toConstructId", "type", "explanation", "sourcePages"],
        properties: {
          fromConstructId: { type: "string" }, toConstructId: { type: "string" },
          type: { type: "string", enum: ["precedes", "influences", "contains", "compares", "measures", "supports", "other"] },
          explanation: { type: "string" }, sourcePages: { type: "array", items: { type: "integer" } },
        },
      },
    },
    evidenceRules: {
      type: "array",
      items: {
        type: "object",
        required: ["label", "definition", "allowedWhen"],
        properties: {
          label: { type: "string", enum: [...FRAMEWORK_EVIDENCE_LABELS] },
          definition: { type: "string" }, allowedWhen: { type: "array", items: { type: "string" } },
        },
      },
    },
    videoAnalysisContract: {
      type: "object",
      required: ["requiredVideoInputs", "requiredExternalInputs", "timelineFields", "overallOutputSections"],
      properties: {
        requiredVideoInputs: { type: "array", items: { type: "string" } },
        requiredExternalInputs: { type: "array", items: { type: "string" } },
        timelineFields: { type: "array", items: { type: "string" } },
        overallOutputSections: { type: "array", items: { type: "string" } },
      },
    },
    limitations: { type: "array", items: { type: "string" } },
    ambiguities: {
      type: "array",
      items: {
        type: "object", required: ["issue", "sourcePages"],
        properties: { issue: { type: "string" }, sourcePages: { type: "array", items: { type: "integer" } } },
      },
    },
    sourceSummary: {
      type: "object", required: ["pagesUsed", "pagesIgnored", "notes"],
      properties: {
        pagesUsed: { type: "array", items: { type: "integer" } },
        pagesIgnored: { type: "array", items: { type: "integer" } },
        notes: { type: "string" },
      },
    },
  },
};
