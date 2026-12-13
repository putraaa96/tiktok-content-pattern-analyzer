"use client";
import { useState } from "react";
import type { AnalysisResult, ScoreKey, ScorePart } from "@/lib/types";

const LABELS: Array<[ScoreKey,string]> = [["hook","Hook"],["clarity","Kejelasan"],["angle","Angle"],["formatFit","Format"],["storytelling","Story"],["ctaFit","CTA"]];
type Feedback = { improvement: ScorePart["improvement"]; example: string | null };

export function ScoreBreakdown({ analysisId, contentScore }: { analysisId: string; contentScore: AnalysisResult["contentScore"] }) {
  const [open,setOpen]=useState<Record<string,"cause"|"improvement"|"example"|undefined>>({});
  const [feedback,setFeedback]=useState<Partial<Record<ScoreKey,Feedback>>>(()=>Object.fromEntries(LABELS.map(([key])=>[key,{improvement:contentScore[key].improvement,example:contentScore[key].example}])));
  const [loading,setLoading]=useState<ScoreKey|null>(null);
  const [batchBusy,setBatchBusy]=useState(false);
  const [error,setError]=useState("");

  async function generateAll() {
    setError("");
    setBatchBusy(true);
    try {
      const response=await fetch(`/api/analyses/${analysisId}/score-feedback/batch`,{method:"POST"});
      const body=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(body.error||"Rekomendasi gagal dibuat");
      setFeedback((value)=>({...value,...body.feedback}));
      setOpen((value)=>({...value,...Object.fromEntries(LABELS.map(([key])=>[key,"improvement" as const]))}));
    } catch (cause) {
      setError(cause instanceof Error?cause.message:"Terjadi kesalahan");
    } finally {
      setBatchBusy(false);
    }
  }

  async function show(key: ScoreKey, section: "cause"|"improvement"|"example") {
    setError("");
    if (open[key] === section) { setOpen((value)=>({...value,[key]:undefined})); return; }
    if (section !== "cause" && !(feedback[key]?.improvement && feedback[key]?.example)) {
      setLoading(key);
      try {
        const response=await fetch(`/api/analyses/${analysisId}/score-feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({scoreKey:key})});
        const body=await response.json().catch(()=>({}));
        if(!response.ok)throw new Error(body.error||"Feedback gagal dibuat");
        setFeedback((value)=>({...value,[key]:{improvement:body.improvement,example:body.example}}));
      } catch (cause) {
        setError(cause instanceof Error?cause.message:"Terjadi kesalahan");
        return;
      } finally {
        setLoading(null);
      }
    }
    setOpen((value)=>({...value,[key]:section}));
  }

  return <div className="stack">
    <div className="row between"><p className="small muted" style={{margin:0}}>Penyebab tersedia langsung. Rekomendasi perbaikan dibuat AI dalam satu permintaan.</p><button type="button" className="button" disabled={batchBusy||loading!==null} onClick={generateAll}>{batchBusy?"Menyusun rekomendasi…":"Buat semua rekomendasi"}</button></div>
    {LABELS.map(([key,label])=>{
      const part=contentScore[key]; const active=open[key]; const detail=feedback[key];
      const tab=(section:"cause"|"improvement"|"example")=>`button ${active===section?"":"secondary"} compact`;
      return <div key={key}>
        <div className="row between small"><span>{label}</span><div className="row"><strong>{part.score}/{part.max}</strong><button type="button" className={tab("cause")} aria-pressed={active==="cause"} onClick={()=>show(key,"cause")}>Penyebab</button><button type="button" className={tab("improvement")} aria-pressed={active==="improvement"} disabled={loading===key||batchBusy} onClick={()=>show(key,"improvement")}>{loading===key?"Membuat…":"Perlu diperbaiki"}</button><button type="button" className={tab("example")} aria-pressed={active==="example"} disabled={loading===key||batchBusy} onClick={()=>show(key,"example")}>Contoh perbaikan</button></div></div>
        <div className="progress"><div style={{width:`${part.score/part.max*100}%`}}/></div>
        {active&&<div className="evidence" style={{marginTop:8}}>
          {active==="cause"&&<p>{part.cause}</p>}
          {active==="improvement"&&<><p>{detail?.improvement?.text}</p>{detail?.improvement?.frameworkRefs.length?<div className="row">{detail.improvement.frameworkRefs.map((ref)=><span className="badge" key={ref}>{ref}</span>)}</div>:null}</>}
          {active==="example"&&<p>{detail?.example}</p>}
        </div>}
      </div>;
    })}
    {error&&<div className="error small">{error}</div>}
  </div>;
}
