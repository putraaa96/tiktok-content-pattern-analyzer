"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Kind = "talent" | "product";
export interface AssetView { id: string; kind: Kind; name: string; size_bytes: number; created_at: string }

const stem = (fileName: string) => fileName.replace(/\.[^.]+$/, "").slice(0, 80) || "Tanpa nama";

export function AssetUploader({ kind }: { kind: Kind }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const label = kind === "talent" ? "talent" : "produk";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const files = data.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
    const typedName = String(data.get("name") || "").trim();
    if (!files.length) { setError("Pilih minimal satu gambar."); return; }
    if (files.length === 1 && !typedName) { setError("Isi nama aset."); return; }
    setBusy(true); setError(""); setNote("");
    const failed: string[] = [];
    let done = 0;
    try {
      for (const file of files) {
        const body = new FormData();
        body.set("kind", kind);
        body.set("name", files.length === 1 ? typedName : stem(file.name));
        body.set("file", file);
        try {
          const res = await fetch("/api/assets", { method: "POST", body });
          if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Gagal mengunggah");
          done += 1;
        } catch (cause) { failed.push(`${file.name}: ${cause instanceof Error ? cause.message : "gagal"}`); }
      }
      if (done) { form.reset(); router.refresh(); setNote(`${done} aset tersimpan.`); }
      if (failed.length) setError(failed.join(" · "));
    } finally { setBusy(false); }
  }

  return <form className="card stack" onSubmit={submit}>
    <div><h2>Tambah {label}</h2><p className="small">PNG, JPG, atau WebP, maks. 10 MB per file. Pilih beberapa file sekaligus untuk unggah massal; namanya diambil dari nama file dan bisa diganti nanti.</p></div>
    <div className="grid grid-2">
      <div className="field"><label htmlFor="asset-name">Nama (untuk satu file)</label><input id="asset-name" className="input" name="name" maxLength={80} placeholder={kind === "talent" ? "Contoh: Astri" : "Contoh: Maybelline"}/></div>
      <div className="field"><label htmlFor="asset-file">Gambar</label><input id="asset-file" className="input" name="file" type="file" multiple accept="image/png,image/jpeg,image/webp"/></div>
    </div>
    {error && <div className="error">{error}</div>}
    {note && <div className="success">{note}</div>}
    <div><button type="submit" className="button" disabled={busy}>{busy ? "Mengunggah…" : `Simpan ${label}`}</button></div>
  </form>;
}

export function AssetCard({ asset }: { asset: AssetView }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(asset.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function call(init: RequestInit) {
    setBusy(true); setError("");
    try {
      const res = await fetch(`/api/assets/${asset.id}`, init);
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Gagal");
      setEditing(false); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Gagal"); }
    finally { setBusy(false); }
  }

  return <div className="asset-card">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="asset-thumb" src={`/api/assets/${asset.id}/file`} alt={asset.name} loading="lazy" decoding="async"/>
    <div className="asset-body">
      {editing
        ? <div className="row"><input className="input" aria-label="Nama aset" value={name} maxLength={80} onChange={(e) => setName(e.target.value)}/>
            <button type="button" className="button compact" disabled={busy || !name.trim()} onClick={() => call({ method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) })}>Simpan</button>
            <button type="button" className="button secondary compact" disabled={busy} onClick={() => { setEditing(false); setName(asset.name); }}>Batal</button></div>
        : <strong className="asset-name" title={asset.name}>{asset.name}</strong>}
      <div className="small muted">{asset.id} · {(asset.size_bytes / 1024).toFixed(0)} KB</div>
      {error && <div className="error small">{error}</div>}
      {!editing && <div className="row">
        <button type="button" className="button secondary compact" disabled={busy} onClick={() => setEditing(true)}>Ganti nama</button>
        <button type="button" className="button danger compact" disabled={busy} onClick={() => { if (window.confirm(`Arsipkan "${asset.name}"? Riwayat lama tetap aman, hanya hilang dari daftar pilihan.`)) call({ method: "DELETE" }); }}>Arsipkan</button>
      </div>}
    </div>
  </div>;
}
