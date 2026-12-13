"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Contract = {
  identity: { name: string; versionLabel: string; type: string; purpose: string; suitableFor: string[]; unsuitableFor: string[] };
  constructs: Array<{
    id: string; name: string; aliases?: string[]; definition: string; role: string; sequenceOrder: number;
    analysisQuestions: string[]; observableEvidence: string[]; requiredInputs: string[]; outputFields: string[]; sourcePages: number[];
  }>;
  relationships: Array<{ fromConstructId: string; toConstructId: string; type: string; explanation: string }>;
  evidenceRules: Array<{ label: string; definition: string; allowedWhen?: string[] }>;
  videoAnalysisContract: {
    requiredVideoInputs: string[]; requiredExternalInputs: string[]; timelineFields: string[]; overallOutputSections: string[];
  };
  limitations: string[];
  ambiguities: Array<{ issue: string; sourcePages: number[] }>;
};

type Draft = {
  id: string;
  name: string;
  status: string;
  sourceName: string;
  sourceSizeBytes: number | null;
  errorMessage: string | null;
  extractionReport: null | {
    format: string; pageCount: number | null; originalCharacterCount: number; submittedCharacterCount: number;
    emptyPages: number; suspectedScan: boolean; truncated: boolean; warnings: string[];
  };
  contract: Contract | null;
};

async function responseJson(response: Response): Promise<Draft> {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Permintaan gagal");
  return data as Draft;
}

function formatBytes(value: number | null): string {
  if (value === null) return "—";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export function FrameworkImportFlow({ initialDrafts = [], initialActiveDraft = null }: { initialDrafts?: Draft[]; initialActiveDraft?: Draft | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<"upload" | "paste">("upload");
  const [draft, setDraft] = useState<Draft | null>(initialActiveDraft);
  const [pendingDrafts, setPendingDrafts] = useState(initialDrafts);
  const [busy, setBusy] = useState<"extract" | "normalize" | "approve" | "cancel" | "">("");
  const [error, setError] = useState("");

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("extract");
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      if (mode === "upload") form.delete("text");
      else form.delete("file");
      const created = await responseJson(await fetch("/api/frameworks/imports", { method: "POST", body: form }));
      setDraft(created);
      setPendingDrafts((current) => [created, ...current.filter((item) => item.id !== created.id)]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membaca framework");
    } finally {
      setBusy("");
    }
  }

  async function normalize() {
    if (!draft) return;
    setBusy("normalize");
    setError("");
    try {
      const normalized = await responseJson(await fetch(`/api/frameworks/imports/${draft.id}/normalize`, { method: "POST" }));
      setDraft(normalized);
      setPendingDrafts((current) => current.map((item) => item.id === normalized.id ? normalized : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membedah framework");
    } finally {
      setBusy("");
    }
  }

  async function approve() {
    if (!draft) return;
    setBusy("approve");
    setError("");
    try {
      const response = await fetch(`/api/frameworks/imports/${draft.id}/approve`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan framework");
      setDraft(null);
      setPendingDrafts((current) => current.filter((item) => item.id !== draft.id));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan framework");
    } finally {
      setBusy("");
    }
  }

  async function cancel() {
    if (!draft) return;
    setBusy("cancel");
    try {
      await fetch(`/api/frameworks/imports/${draft.id}/cancel`, { method: "POST" });
      setDraft(null);
      setPendingDrafts((current) => current.filter((item) => item.id !== draft.id));
      setError("");
    } finally {
      setBusy("");
    }
  }

  if (!draft) return <div className="stack"><form className="card stack" onSubmit={create}>
    <div>
      <div className="eyebrow">Import terstruktur</div>
      <h2>Tambah framework</h2>
      <p className="small">File dibaca lokal lebih dulu. Framework baru masuk katalog setelah hasil bedah direview dan disimpan.</p>
    </div>
    <div className="row">
      <button type="button" className={`button ${mode === "upload" ? "" : "secondary"}`} onClick={() => setMode("upload")}>Upload PDF/TXT/MD</button>
      <button type="button" className={`button ${mode === "paste" ? "" : "secondary"}`} onClick={() => setMode("paste")}>Paste teks</button>
    </div>
    <div className="field"><label>Nama framework</label><input className="input" name="name" minLength={2} maxLength={120} required /></div>
    <div className="field"><label>Deskripsi</label><input className="input" name="description" maxLength={1000} /></div>
    {mode === "upload"
      ? <div className="field"><label>File sumber</label><input className="input" name="file" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown" required /></div>
      : <div className="field"><label>Isi framework</label><textarea className="textarea" name="text" minLength={40} required placeholder="Paste isi framework di sini…" /></div>}
    <p className="small muted">PDF maksimal 20 MB/100 halaman. TXT/MD maksimal 2 MB. Maksimal 120.000 karakter dikirim ke Gemini. PDF scan ditolak dan perlu di-OCR terlebih dahulu.</p>
    {error && <div className="error">{error}</div>}
    <button type="submit" className="button" disabled={Boolean(busy)}>{busy === "extract" ? "Membaca sumber…" : "Baca dan preview ekstraksi"}</button>
  </form>{pendingDrafts.length > 0 && <section className="card stack"><div><h2>Lanjutkan draft</h2><p className="small">Draft yang belum disimpan tetap tersedia setelah refresh.</p></div>{pendingDrafts.map((item) => <div className="row between card soft" key={item.id}><div><strong>{item.name}</strong><div className="small muted">{item.sourceName} · {item.status}{item.errorMessage ? ` · ${item.errorMessage}` : ""}</div></div><button className="button secondary" type="button" onClick={() => { setDraft(item); setError(""); }}>Buka</button></div>)}</section>}</div>;

  const report = draft.extractionReport;
  const contract = draft.contract;
  return <div className="stack">
    <section className="card stack">
      <div className="row between"><div><div className="eyebrow">Draft staging</div><h2>{draft.name}</h2></div><span className="badge">{draft.status}</span></div>
      <div className="grid grid-3">
        <div><div className="small muted">Sumber</div><strong>{draft.sourceName}</strong><div className="small muted">{formatBytes(draft.sourceSizeBytes)}</div></div>
        <div><div className="small muted">Halaman</div><strong>{report?.pageCount ?? "Paste teks"}</strong><div className="small muted">{report?.emptyPages || 0} kosong</div></div>
        <div><div className="small muted">Karakter</div><strong>{report?.submittedCharacterCount.toLocaleString("id-ID")}</strong><div className="small muted">dari {report?.originalCharacterCount.toLocaleString("id-ID")}</div></div>
      </div>
      {report?.warnings.map((warning) => <div className="error" key={warning}>{warning}</div>)}
      {draft.errorMessage && <div className="error">{draft.errorMessage}</div>}
      {error && <div className="error">{error}</div>}
      <div className="row">
        <button type="button" className="button" onClick={normalize} disabled={Boolean(busy)}>{busy === "normalize" ? "Membedah dan memvalidasi…" : contract ? "Bedah ulang" : "Bedah framework"}</button>
        <button type="button" className="button secondary" onClick={cancel} disabled={Boolean(busy)}>{busy === "cancel" ? "Membatalkan…" : "Batal"}</button>
      </div>
    </section>

    {contract && <section className="card stack">
      <div className="row between"><div><div className="eyebrow">Preview contract</div><h2>{contract.identity.name} · v{contract.identity.versionLabel}</h2></div><span className="badge green">{contract.identity.type}</span></div>
      <p>{contract.identity.purpose}</p>
      <div><h3>Construct berurutan</h3><div className="stack">{contract.constructs.map((construct) => <div className="card soft" key={construct.id}>
        <div className="row between"><strong>{construct.sequenceOrder}. {construct.name}</strong><code>{construct.id}</code></div>
        <p>{construct.definition}</p><div className="small muted">Fungsi: {construct.role}{construct.sourcePages.length ? ` · Halaman ${construct.sourcePages.join(", ")}` : ""}</div>
        {(construct.aliases?.length || 0) > 0 && <div className="small muted">Alias: {construct.aliases?.join(", ")}</div>}
        <details className="contract-detail"><summary>Detail construct</summary><div className="grid grid-2">
          <div><h3>Pertanyaan analisis</h3><ul>{construct.analysisQuestions.map((item) => <li key={item}>{item}</li>)}</ul></div>
          <div><h3>Evidence yang dapat diamati</h3><ul>{construct.observableEvidence.map((item) => <li key={item}>{item}</li>)}</ul></div>
          <div><h3>Input yang dibutuhkan</h3><div className="row">{construct.requiredInputs.map((item) => <span className="badge" key={item}>{item}</span>)}</div></div>
          <div><h3>Field output</h3><div className="row">{construct.outputFields.map((item) => <code key={item}>{item}</code>)}</div></div>
        </div></details>
      </div>)}</div></div>
      <div className="grid grid-2">
        <div><h3>Relasi</h3>{contract.relationships.length ? contract.relationships.map((item, index) => <p className="small" key={`${item.fromConstructId}-${item.toConstructId}-${index}`}><code>{item.fromConstructId}</code> → <code>{item.toConstructId}</code> ({item.type}): {item.explanation}</p>) : <p className="small">Tidak ada relasi eksplisit.</p>}</div>
        <div><h3>Aturan evidence</h3>{contract.evidenceRules.map((rule) => <div key={rule.label}><p className="small"><strong>{rule.label}</strong>: {rule.definition}</p>{(rule.allowedWhen?.length || 0) > 0 && <p className="small muted">Dipakai ketika: {rule.allowedWhen?.join(" · ")}</p>}</div>)}</div>
      </div>
      <details className="contract-detail" open><summary>Video analysis contract</summary><div className="grid grid-2">
        <div><h3>Input video</h3><p className="small">{contract.videoAnalysisContract.requiredVideoInputs.join(" · ") || "Tidak ada"}</p></div>
        <div><h3>Input eksternal</h3><p className="small">{contract.videoAnalysisContract.requiredExternalInputs.join(" · ") || "Tidak ada"}</p></div>
        <div><h3>Field timeline</h3><p className="small">{contract.videoAnalysisContract.timelineFields.join(" · ") || "Tidak ada"}</p></div>
        <div><h3>Bagian output wajib</h3><p className="small">{contract.videoAnalysisContract.overallOutputSections.join(" · ") || "Tidak ada"}</p></div>
      </div></details>
      <div className="grid grid-2"><div><h3>Limitasi</h3><p className="small">{contract.limitations.join(" · ") || "Tidak disebutkan"}</p></div><div><h3>Ambiguitas</h3>{contract.ambiguities.length > 0 ? contract.ambiguities.map((item, index) => <p className="small" key={index}>{item.issue}{item.sourcePages.length ? ` (hal. ${item.sourcePages.join(", ")})` : ""}</p>) : <p className="small">Tidak ada ambiguitas yang dicatat.</p>}</div></div>
      <div className="row">
        <button type="button" className="button" onClick={approve} disabled={Boolean(busy)}>{busy === "approve" ? "Menyimpan…" : "Simpan framework"}</button>
        <button type="button" className="button secondary" onClick={normalize} disabled={Boolean(busy)}>Bedah ulang</button>
        <button type="button" className="button danger" onClick={cancel} disabled={Boolean(busy)}>Batal</button>
      </div>
    </section>}
  </div>;
}
