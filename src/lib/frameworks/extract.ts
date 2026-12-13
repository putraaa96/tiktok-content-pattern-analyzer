import path from "node:path";

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const MAX_TEXT_BYTES = 2 * 1024 * 1024;
export const MAX_FRAMEWORK_CHARACTERS = 120_000;
const MAX_PDF_PAGES = 100;

export interface FrameworkExtractedPage {
  pageNumber: number;
  text: string;
  characterCount: number;
}

export interface FrameworkExtractionReport {
  format: "pdf" | "text" | "markdown" | "paste";
  mimeType: string;
  pageCount: number | null;
  originalCharacterCount: number;
  submittedCharacterCount: number;
  emptyPages: number;
  suspectedScan: boolean;
  truncated: boolean;
  pageCharacters: Array<{ pageNumber: number; characterCount: number }>;
  warnings: string[];
}

export interface FrameworkExtractionResult {
  text: string;
  pages: FrameworkExtractedPage[];
  report: FrameworkExtractionReport;
}

export class FrameworkExtractionError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "FrameworkExtractionError";
  }
}

function normalizeText(value: string): string {
  return value.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").normalize("NFC").trim();
}

function extension(name: string): string {
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] || "";
}

function isPdf(buffer: Uint8Array): boolean {
  return new TextDecoder("ascii").decode(buffer.subarray(0, 5)) === "%PDF-";
}

function decodeUtf8(buffer: Uint8Array): string {
  if (buffer.includes(0)) throw new FrameworkExtractionError("UNSUPPORTED_BINARY", "File teks mengandung data biner dan tidak dapat dibaca sebagai UTF-8");
  try {
    return normalizeText(new TextDecoder("utf-8", { fatal: true }).decode(buffer));
  } catch {
    throw new FrameworkExtractionError("INVALID_UTF8", "File TXT/MD harus menggunakan encoding UTF-8");
  }
}

function truncateText(value: string): { text: string; truncated: boolean } {
  if (value.length <= MAX_FRAMEWORK_CHARACTERS) return { text: value, truncated: false };
  return { text: value.slice(0, MAX_FRAMEWORK_CHARACTERS).trimEnd(), truncated: true };
}

function joinTextItems(items: unknown[]): string {
  const chunks: string[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object" || !("str" in item)) continue;
    const value = String((item as { str?: string }).str || "");
    if (!value) continue;
    chunks.push(value);
    if ((item as { hasEOL?: boolean }).hasEOL) chunks.push("\n");
    else chunks.push(" ");
  }
  return normalizeText(chunks.join("").replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " "));
}

function truncatePages(pages: FrameworkExtractedPage[]): { pages: FrameworkExtractedPage[]; text: string; truncated: boolean } {
  const output: FrameworkExtractedPage[] = [];
  let remaining = MAX_FRAMEWORK_CHARACTERS;
  let truncated = false;
  for (const page of pages) {
    if (remaining <= 0) {
      truncated = true;
      break;
    }
    const pageText = page.text.length > remaining ? page.text.slice(0, remaining).trimEnd() : page.text;
    if (pageText.length < page.text.length) truncated = true;
    output.push({ ...page, text: pageText });
    remaining -= pageText.length;
    if (remaining > 0) remaining -= 2;
  }
  return { pages: output, text: output.map((page) => page.text).filter(Boolean).join("\n\n"), truncated };
}

export function pdfJsDirectoryUrl(directoryPath: string): string {
  return `${directoryPath.replaceAll("\\", "/").replace(/\/+$/, "")}/`;
}

export function pdfJsAssetDirectoryUrls(pdfJsRoot: string): {
  cMapUrl: string;
  iccUrl: string;
  standardFontDataUrl: string;
  wasmUrl: string;
} {
  return {
    cMapUrl: pdfJsDirectoryUrl(path.join(pdfJsRoot, "cmaps")),
    iccUrl: pdfJsDirectoryUrl(path.join(pdfJsRoot, "iccs")),
    standardFontDataUrl: pdfJsDirectoryUrl(path.join(pdfJsRoot, "standard_fonts")),
    wasmUrl: pdfJsDirectoryUrl(path.join(pdfJsRoot, "wasm")),
  };
}

async function extractPdf(buffer: Uint8Array, mimeType: string): Promise<FrameworkExtractionResult> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const assetUrls = pdfJsAssetDirectoryUrls(path.resolve(process.cwd(), "node_modules", "pdfjs-dist"));
  const loadingTask = pdfjs.getDocument({ data: buffer, ...assetUrls });
  try {
    const document = await loadingTask.promise;
    if (document.numPages > MAX_PDF_PAGES) {
      throw new FrameworkExtractionError("PDF_TOO_MANY_PAGES", `PDF maksimal ${MAX_PDF_PAGES} halaman`);
    }

    const originalPages: FrameworkExtractedPage[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = joinTextItems(content.items as unknown[]);
      originalPages.push({ pageNumber, text, characterCount: text.length });
      page.cleanup();
    }

    const originalCharacterCount = originalPages.reduce((total, page) => total + page.characterCount, 0);
    const emptyPages = originalPages.filter((page) => page.characterCount < 10).length;
    const nonEmptyRatio = document.numPages === 0 ? 0 : (document.numPages - emptyPages) / document.numPages;
    const suspectedScan = originalCharacterCount < Math.max(80, document.numPages * 30) || nonEmptyRatio < 0.35;
    if (suspectedScan) {
      throw new FrameworkExtractionError(
        "PDF_SCAN_SUSPECTED",
        `PDF tampaknya berupa scan atau tidak memiliki text layer. Teks hanya terbaca pada ${document.numPages - emptyPages} dari ${document.numPages} halaman. Gunakan PDF yang sudah di-OCR atau pilih Paste teks.`,
      );
    }

    const limited = truncatePages(originalPages);
    const warnings = limited.truncated
      ? [`Teks melebihi ${MAX_FRAMEWORK_CHARACTERS.toLocaleString("id-ID")} karakter; hanya bagian awal per urutan halaman yang dikirim ke Gemini.`]
      : [];
    return {
      text: limited.text,
      pages: limited.pages,
      report: {
        format: "pdf",
        mimeType,
        pageCount: document.numPages,
        originalCharacterCount,
        submittedCharacterCount: limited.text.length,
        emptyPages,
        suspectedScan: false,
        truncated: limited.truncated,
        pageCharacters: originalPages.map((page) => ({ pageNumber: page.pageNumber, characterCount: page.characterCount })),
        warnings,
      },
    };
  } catch (error) {
    if (error instanceof FrameworkExtractionError) throw error;
    const message = error instanceof Error ? error.message : "PDF tidak dapat dibaca";
    if (/password/i.test(message)) throw new FrameworkExtractionError("PDF_PASSWORD_PROTECTED", "PDF dilindungi kata sandi dan tidak dapat dibaca");
    throw new FrameworkExtractionError("PDF_INVALID", `PDF tidak dapat dibaca: ${message.slice(0, 180)}`);
  } finally {
    await loadingTask.destroy();
  }
}

function extractText(buffer: Uint8Array, format: "text" | "markdown", mimeType: string): FrameworkExtractionResult {
  const original = decodeUtf8(buffer);
  if (original.length < 40) throw new FrameworkExtractionError("TEXT_TOO_SHORT", "Isi framework terlalu pendek; masukkan sedikitnya 40 karakter");
  const limited = truncateText(original);
  return {
    text: limited.text,
    pages: [],
    report: {
      format,
      mimeType,
      pageCount: null,
      originalCharacterCount: original.length,
      submittedCharacterCount: limited.text.length,
      emptyPages: 0,
      suspectedScan: false,
      truncated: limited.truncated,
      pageCharacters: [],
      warnings: limited.truncated ? [`Teks dipotong pada ${MAX_FRAMEWORK_CHARACTERS.toLocaleString("id-ID")} karakter.`] : [],
    },
  };
}

export async function extractFrameworkBuffer(input: {
  buffer: Uint8Array;
  fileName: string;
  mimeType?: string;
}): Promise<FrameworkExtractionResult> {
  const mimeType = (input.mimeType || "application/octet-stream").toLowerCase().split(";", 1)[0];
  const ext = extension(input.fileName);
  const pdfMagic = isPdf(input.buffer);
  const claimsPdf = mimeType === "application/pdf" || ext === "pdf";
  if (claimsPdf || pdfMagic) {
    if (!pdfMagic) throw new FrameworkExtractionError("MIME_MAGIC_MISMATCH", "File mengaku sebagai PDF tetapi magic bytes PDF tidak ditemukan");
    if (input.buffer.byteLength > MAX_PDF_BYTES) throw new FrameworkExtractionError("FILE_TOO_LARGE", "Ukuran PDF maksimal 20 MB");
    return extractPdf(input.buffer, "application/pdf");
  }

  const textMime = mimeType === "text/plain" || mimeType === "text/markdown" || mimeType === "application/octet-stream" || mimeType === "";
  const textExt = ext === "txt" || ext === "md" || ext === "markdown";
  if (!textMime || !textExt) {
    throw new FrameworkExtractionError("UNSUPPORTED_FORMAT", "Format framework harus PDF, TXT, atau MD");
  }
  if (input.buffer.byteLength > MAX_TEXT_BYTES) throw new FrameworkExtractionError("FILE_TOO_LARGE", "Ukuran TXT/MD maksimal 2 MB");
  const format = ext === "md" || ext === "markdown" ? "markdown" : "text";
  return extractText(input.buffer, format, format === "markdown" ? "text/markdown" : "text/plain");
}

export async function extractFrameworkFile(file: File): Promise<FrameworkExtractionResult> {
  if (file.size <= 0) throw new FrameworkExtractionError("EMPTY_FILE", "File framework kosong");
  return extractFrameworkBuffer({
    buffer: new Uint8Array(await file.arrayBuffer()),
    fileName: file.name,
    mimeType: file.type,
  });
}

export function extractFrameworkPaste(value: string): FrameworkExtractionResult {
  const original = normalizeText(value);
  if (original.length < 40) throw new FrameworkExtractionError("TEXT_TOO_SHORT", "Isi framework terlalu pendek; masukkan sedikitnya 40 karakter");
  if (Buffer.byteLength(original, "utf8") > MAX_TEXT_BYTES) throw new FrameworkExtractionError("FILE_TOO_LARGE", "Teks framework maksimal 2 MB");
  const limited = truncateText(original);
  return {
    text: limited.text,
    pages: [],
    report: {
      format: "paste",
      mimeType: "text/plain",
      pageCount: null,
      originalCharacterCount: original.length,
      submittedCharacterCount: limited.text.length,
      emptyPages: 0,
      suspectedScan: false,
      truncated: limited.truncated,
      pageCharacters: [],
      warnings: limited.truncated ? [`Teks dipotong pada ${MAX_FRAMEWORK_CHARACTERS.toLocaleString("id-ID")} karakter.`] : [],
    },
  };
}
