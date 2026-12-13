import "server-only";
import { createHash } from "node:crypto";
import { db, transaction } from "@/lib/db";
import { env } from "@/lib/env";
import { generateJsonWithVikey } from "@/lib/ai/vikey";
import { saveFrameworkSource } from "@/lib/storage";
import { telemetryRepo, type Row } from "@/lib/db/repositories";
import { id, nowIso, safeError, safeJson } from "@/lib/utils";
import {
  extractFrameworkFile,
  extractFrameworkPaste,
  type FrameworkExtractionReport,
  type FrameworkExtractionResult,
} from "./extract.ts";
import {
  frameworkContractResponseSchema,
  frameworkContractSha256,
  normalizeFrameworkContract,
  type FrameworkContract,
} from "./contracts.ts";
import { buildFrameworkNormalizerPrompt, FRAMEWORK_NORMALIZER_PROMPT_VERSION } from "./prompt.ts";

export type FrameworkImportStatus = "uploaded" | "extracted" | "normalizing" | "review" | "failed" | "approved" | "cancelled";

export interface FrameworkImportView {
  id: string;
  name: string;
  description: string;
  inputMode: "upload" | "paste";
  sourceName: string;
  sourceMimeType: string;
  sourceSizeBytes: number | null;
  status: FrameworkImportStatus;
  errorCode: string | null;
  errorMessage: string | null;
  extractionReport: FrameworkExtractionReport | null;
  contract: FrameworkContract | null;
  approvedFrameworkVersionId: string | null;
  createdAt: string;
  updatedAt: string;
}

function cleanName(value: string): string {
  const name = value.trim();
  if (name.length < 2 || name.length > 120) throw new Error("Nama framework harus 2–120 karakter");
  return name;
}

function cleanDescription(value: string | undefined): string {
  return (value || "").trim().slice(0, 1_000);
}

function rowToView(row: Row): FrameworkImportView {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description || ""),
    inputMode: String(row.input_mode) as "upload" | "paste",
    sourceName: String(row.source_name || ""),
    sourceMimeType: String(row.source_mime_type || ""),
    sourceSizeBytes: row.source_size_bytes === null ? null : Number(row.source_size_bytes),
    status: String(row.status) as FrameworkImportStatus,
    errorCode: row.error_code === null ? null : String(row.error_code),
    errorMessage: row.error_message_safe === null ? null : String(row.error_message_safe),
    extractionReport: safeJson<FrameworkExtractionReport | null>(row.extraction_report_json as string | null, null),
    contract: safeJson<FrameworkContract | null>(row.contract_json as string | null, null),
    approvedFrameworkVersionId: row.approved_framework_version_id === null ? null : String(row.approved_framework_version_id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function getDraftRow(draftId: string): Row {
  const row = db.prepare("SELECT * FROM framework_import_drafts WHERE id=?").get(draftId) as Row | undefined;
  if (!row) throw new Error("Draft import framework tidak ditemukan");
  return row;
}

function textForStorage(extraction: FrameworkExtractionResult): string {
  if (extraction.pages.length === 0) return extraction.text;
  return extraction.pages.map((page) => `[HALAMAN ${page.pageNumber}]\n${page.text}`).join("\n\n");
}

function hydrateExtraction(row: Row): FrameworkExtractionResult {
  const report = safeJson<FrameworkExtractionReport | null>(row.extraction_report_json as string | null, null);
  if (!report || !row.extracted_text) throw new Error("Hasil ekstraksi draft tidak tersedia");
  return { text: String(row.extracted_text), pages: [], report };
}

function nextFrameworkVersion(name: string): { frameworkId: string | null; version: number } {
  const framework = db.prepare("SELECT id FROM frameworks WHERE lower(name)=lower(?)").get(name) as { id: string } | undefined;
  if (!framework) return { frameworkId: null, version: 1 };
  const latest = db.prepare("SELECT COALESCE(MAX(version),0) version FROM framework_versions WHERE framework_id=?")
    .get(framework.id) as { version: number };
  return { frameworkId: framework.id, version: Number(latest.version) + 1 };
}

export function getFrameworkImport(draftId: string): FrameworkImportView {
  return rowToView(getDraftRow(draftId));
}

export function listPendingFrameworkImports(limit = 20): FrameworkImportView[] {
  const rows = db.prepare(`SELECT * FROM framework_import_drafts
    WHERE status NOT IN ('approved','cancelled') ORDER BY updated_at DESC LIMIT ?`).all(limit) as Row[];
  return rows.map(rowToView);
}

export async function createFrameworkImport(input: {
  name: string;
  description?: string;
  file?: File;
  text?: string;
}): Promise<FrameworkImportView> {
  const name = cleanName(input.name);
  const description = cleanDescription(input.description);
  if (Boolean(input.file) === Boolean(input.text?.trim())) throw new Error("Pilih tepat satu sumber: file atau paste teks");

  let extraction: FrameworkExtractionResult;
  let inputMode: "upload" | "paste";
  let sourceName: string;
  let sourcePath: string | null = null;
  let sourceMimeType: string;
  let sourceSizeBytes: number;
  let sourceSha256: string;

  if (input.file) {
    extraction = await extractFrameworkFile(input.file);
    inputMode = "upload";
    sourceName = input.file.name;
    sourceMimeType = extraction.report.mimeType;
    sourceSizeBytes = input.file.size;
    const bytes = Buffer.from(await input.file.arrayBuffer());
    sourceSha256 = createHash("sha256").update(bytes).digest("hex");
    sourcePath = await saveFrameworkSource(input.file);
  } else {
    const text = input.text || "";
    extraction = extractFrameworkPaste(text);
    inputMode = "paste";
    sourceName = "paste-text.txt";
    sourceMimeType = "text/plain";
    sourceSizeBytes = Buffer.byteLength(text, "utf8");
    sourceSha256 = createHash("sha256").update(text.normalize("NFC")).digest("hex");
  }

  const draftId = id("fwi_");
  const now = nowIso();
  db.prepare(`INSERT INTO framework_import_drafts
    (id,name,description,input_mode,source_name,source_path,source_mime_type,source_size_bytes,source_sha256,
     extracted_text,extraction_report_json,status,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,'extracted',?,?)`)
    .run(draftId, name, description, inputMode, sourceName, sourcePath, sourceMimeType, sourceSizeBytes, sourceSha256,
      textForStorage(extraction), JSON.stringify(extraction.report), now, now);
  return getFrameworkImport(draftId);
}

export function createFrameworkImportFromVersion(versionId: string): FrameworkImportView {
  const source = db.prepare(`SELECT fv.*,f.name framework_name,f.description framework_description
    FROM framework_versions fv JOIN frameworks f ON f.id=fv.framework_id WHERE fv.id=?`).get(versionId) as Row | undefined;
  if (!source) throw new Error("Versi framework lama tidak ditemukan");
  if (source.contract_json && String(source.contract_json).trim()) throw new Error("Versi framework ini sudah mempunyai contract JSON");
  const content = String(source.content || "").trim();
  if (content.length < 40) throw new Error("Isi framework lama terlalu pendek untuk dibedah ulang");
  const report = safeJson<FrameworkExtractionReport | null>(source.extraction_report_json as string | null, null) || {
    format: "paste",
    mimeType: String(source.source_mime_type || "text/plain"),
    pageCount: null,
    originalCharacterCount: content.length,
    submittedCharacterCount: content.length,
    emptyPages: 0,
    suspectedScan: false,
    truncated: false,
    pageCharacters: [],
    warnings: ["Draft dibuat dari content framework legacy yang tersimpan; nomor halaman mungkin tidak tersedia."],
  } satisfies FrameworkExtractionReport;
  const draftId = id("fwi_");
  const now = nowIso();
  const inputMode = source.source_path ? "upload" : "paste";
  const sourceName = `legacy-${String(source.source_name || `framework-v${source.version}`)}`;
  const sourceSha256 = source.source_sha256 || createHash("sha256").update(content).digest("hex");
  db.prepare(`INSERT INTO framework_import_drafts
    (id,name,description,input_mode,source_name,source_path,source_mime_type,source_size_bytes,source_sha256,
     extracted_text,extraction_report_json,status,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,'extracted',?,?)`)
    .run(draftId, source.framework_name, source.framework_description || "", inputMode, sourceName,
      source.source_path || null, source.source_mime_type || "text/plain", Buffer.byteLength(content, "utf8"),
      sourceSha256, content, JSON.stringify(report), now, now);
  return getFrameworkImport(draftId);
}

export async function normalizeFrameworkImport(draftId: string): Promise<FrameworkImportView> {
  const row = getDraftRow(draftId);
  if (row.status === "approved") return rowToView(row);
  if (row.status === "cancelled") throw new Error("Draft sudah dibatalkan");
  if (!row.extracted_text) throw new Error("Draft belum mempunyai hasil ekstraksi");
  const version = nextFrameworkVersion(String(row.name)).version;
  const extraction = hydrateExtraction(row);
  const now = nowIso();
  db.prepare("UPDATE framework_import_drafts SET status='normalizing',error_code=NULL,error_message_safe=NULL,updated_at=? WHERE id=?")
    .run(now, draftId);

  try {
    const response = await generateJsonWithVikey({
      prompt: buildFrameworkNormalizerPrompt({
        frameworkName: String(row.name),
        versionLabel: String(version),
        sourceName: String(row.source_name || "paste-text.txt"),
        extraction,
      }),
      model: env.vikeyModel,
      responseJsonSchema: frameworkContractResponseSchema,
      maxOutputTokens: 32_768,
      temperature: 0.1,
      validateResult: (candidate) => {
        try {
          normalizeFrameworkContract(candidate, {
            frameworkName: String(row.name), pageCount: extraction.report.pageCount,
            versionLabel: String(version),
          });
          return [];
        } catch (error) {
          return [String((error as Error).message).slice(0, 1_000)];
        }
      },
    });
    const contract = normalizeFrameworkContract(response.result, {
      frameworkName: String(row.name),
      pageCount: extraction.report.pageCount,
      versionLabel: String(version),
    });
    const contractSha256 = frameworkContractSha256(contract);
    db.prepare(`UPDATE framework_import_drafts SET status='review',contract_json=?,contract_sha256=?,updated_at=? WHERE id=?`)
      .run(JSON.stringify(contract), contractSha256, nowIso(), draftId);
    telemetryRepo.record({
      entityType: "framework_import",
      entityId: draftId,
      event: `framework_normalized:${FRAMEWORK_NORMALIZER_PROMPT_VERSION}`,
      model: env.vikeyModel,
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
      thinkingTokens: response.thinkingTokens,
      latencyMs: response.latencyMs,
      cost: response.estimatedCostUsd,
    });
    return getFrameworkImport(draftId);
  } catch (error) {
    const message = safeError(error);
    db.prepare("UPDATE framework_import_drafts SET status='failed',error_code='NORMALIZATION_FAILED',error_message_safe=?,updated_at=? WHERE id=?")
      .run(message, nowIso(), draftId);
    telemetryRepo.record({
      entityType: "framework_import",
      entityId: draftId,
      event: "framework_normalization_failed",
      model: env.vikeyModel,
      errorCode: "NORMALIZATION_FAILED",
    });
    throw new Error(message);
  }
}

export function approveFrameworkImport(draftId: string): { frameworkId: string; frameworkVersionId: string; version: number } {
  return transaction(() => {
    const row = getDraftRow(draftId);
    if (row.status === "approved" && row.approved_framework_version_id) {
      const versionRow = db.prepare("SELECT framework_id,version FROM framework_versions WHERE id=?")
        .get(row.approved_framework_version_id) as { framework_id: string; version: number };
      return { frameworkId: versionRow.framework_id, frameworkVersionId: String(row.approved_framework_version_id), version: Number(versionRow.version) };
    }
    if (row.status !== "review" || !row.contract_json || !row.contract_sha256) {
      throw new Error("Framework harus selesai dibedah dan direview sebelum disimpan");
    }

    const next = nextFrameworkVersion(String(row.name));
    const frameworkId = next.frameworkId || id("fw_");
    const versionId = id("fwv_");
    const now = nowIso();
    const report = safeJson<FrameworkExtractionReport | null>(row.extraction_report_json as string | null, null);
    const contract = normalizeFrameworkContract(JSON.parse(String(row.contract_json)), {
      frameworkName: String(row.name),
      pageCount: report?.pageCount ?? null,
      versionLabel: String(next.version),
    });
    const contractJson = JSON.stringify(contract);
    const contractSha256 = frameworkContractSha256(contract);
    if (next.frameworkId) {
      db.prepare("UPDATE frameworks SET description=?,status='active',updated_at=? WHERE id=?")
        .run(String(row.description || ""), now, frameworkId);
    } else {
      db.prepare("INSERT INTO frameworks (id,name,description,status,created_at,updated_at) VALUES (?,?,?,'active',?,?)")
        .run(frameworkId, String(row.name), String(row.description || ""), now, now);
    }
    db.prepare(`INSERT INTO framework_versions
      (id,framework_id,version,source_name,source_path,content,status,created_at,contract_json,contract_sha256,
       extraction_report_json,source_mime_type,source_sha256,updated_at,approved_at)
      VALUES (?,?,?,?,?,?,'ready',?,?,?,?,?,?,?,?)`)
      .run(versionId, frameworkId, next.version, row.source_name, row.source_path, row.extracted_text, now,
        contractJson, contractSha256, row.extraction_report_json, row.source_mime_type, row.source_sha256, now, now);
    db.prepare(`UPDATE framework_import_drafts SET status='approved',contract_json=?,contract_sha256=?,approved_framework_version_id=?,updated_at=? WHERE id=?`)
      .run(contractJson, contractSha256, versionId, now, draftId);
    return { frameworkId, frameworkVersionId: versionId, version: next.version };
  });
}

export function cancelFrameworkImport(draftId: string): FrameworkImportView {
  const row = getDraftRow(draftId);
  if (row.status === "approved") throw new Error("Framework yang sudah disimpan tidak dapat dibatalkan dari draft");
  db.prepare("UPDATE framework_import_drafts SET status='cancelled',updated_at=? WHERE id=?")
    .run(nowIso(), draftId);
  return getFrameworkImport(draftId);
}
