"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeepAnalysisButton({ videoId, analysisId }: { videoId:string; analysisId:string }) {
  const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const router=useRouter();
  async function run(){ setBusy(true);setError(""); try { const response=await fetch(`/api/videos/${videoId}/deep-analysis`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({analysisId})}); const data=await response.json().catch(()=>({})); if(!response.ok)throw new Error(data.error||"Gagal menjalankan Deep Analysis"); router.push(`/jobs/${data.job.id}`); } catch(cause){ setError(cause instanceof Error?cause.message:"Terjadi kesalahan"); } finally { setBusy(false); } }
  return <div><button type="button" className="button" disabled={busy} onClick={run}>{busy?"Menyiapkan…":"Jalankan Deep Analysis"}</button>{error&&<div className="error" style={{marginTop:10}}>{error}</div>}</div>;
}
