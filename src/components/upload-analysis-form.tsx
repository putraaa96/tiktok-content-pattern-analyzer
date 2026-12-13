"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface FrameworkOption { id: string; name: string; version: number }

export function UploadAnalysisForm({ frameworks }: { frameworks: FrameworkOption[] }) {
  const router = useRouter();
  const [mode,setMode] = useState<"upload"|"url">("upload");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [declaredWinning,setDeclaredWinning] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const formData = new FormData(event.currentTarget);
      const payload = mode === "upload" ? formData : JSON.stringify(Object.fromEntries(formData.entries()));
      const response = await fetch("/api/analyses", { method:"POST", body:payload, headers:mode === "url" ? {"Content-Type":"application/json"} : undefined });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal membuat analisis");
      router.push(`/jobs/${data.job.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan");
    } finally {
      setBusy(false);
    }
  }
  return <form className="stack" onSubmit={submit}>
    <div className="row"><button type="button" className={`button ${mode!=="upload"?"secondary":""}`} onClick={()=>setMode("upload")}>Upload video</button><button type="button" className={`button ${mode!=="url"?"secondary":""}`} onClick={()=>setMode("url")}>URL TikTok</button></div>
    {mode === "upload" ? <label className="dropzone"><div><strong>Pilih video MP4, MOV, WebM, atau MKV</strong><p>Video diproses lokal, dikirim ke Gemini untuk analisis, lalu dibersihkan sesuai TTL.</p><input name="video" type="file" accept="video/mp4,video/quicktime,video/webm,video/x-matroska" required/></div></label>
      : <div className="field"><label>URL TikTok publik</label><input className="input" name="url" type="url" placeholder="https://www.tiktok.com/@creator/video/..." required/><p className="small">Video publik diambil otomatis untuk analisis lokal. Sistem tidak melewati login, CAPTCHA, atau pembatasan akses.</p></div>}
    <div className="field">
      <label htmlFor="frameworkVersionId">Framework analisis (opsional)</label>
      <select className="input" id="frameworkVersionId" name="frameworkVersionId" defaultValue="">
        <option value="">Tanpa framework</option>
        {frameworks.map((framework) => <option key={framework.id} value={framework.id}>{framework.name} · v{framework.version}</option>)}
      </select>
      <p className="small">Hanya framework dengan contract yang sudah disetujui dapat dipilih.</p>
    </div>
    <label className="row" style={{alignItems:"flex-start"}}>
      <input name="declaredWinning" type="checkbox" checked={declaredWinning} onChange={(event)=>setDeclaredWinning(event.target.checked)}/>
      <span><strong>Video ini sudah winning menurut data saya</strong><br/><span className="small">Deklarasi dan metrik menjadi konteks penjelasan, tidak masuk Content Score.</span></span>
    </label>
    {declaredWinning && <div className="card" style={{padding:16}}>
      <div className="row between"><strong>Metrik manual (opsional)</strong><span className="badge">Tidak diverifikasi</span></div>
      <div className="grid grid-3" style={{marginTop:12}}>
        <input className="input" name="views" type="number" min="0" step="1" placeholder="Views"/>
        <input className="input" name="likes" type="number" min="0" step="1" placeholder="Likes"/>
        <input className="input" name="comments" type="number" min="0" step="1" placeholder="Comments"/>
        <input className="input" name="shares" type="number" min="0" step="1" placeholder="Shares"/>
        <input className="input" name="orders" type="number" min="0" step="1" placeholder="Orders"/>
        <input className="input" name="gmv" type="number" min="0" step="0.01" placeholder="GMV"/>
      </div>
    </div>}
    {error && <div className="error">{error}</div>}
    <button type="submit" className="button" disabled={busy}>{busy ? "Menyiapkan video…" : "Mulai Quick Scan"}</button>
  </form>;
}
