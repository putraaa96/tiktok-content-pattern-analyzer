"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Job { id:string; status:string; progress:number; stage_message?:string; error_message_safe?:string; analysis_id?:string }

export function JobWatcher({ initial }: { initial: Job }) {
  const router = useRouter();
  const [job,setJob] = useState(initial);
  useEffect(() => {
    if (["COMPLETED","FAILED"].includes(job.status)) return;
    const timer = setInterval(async () => {
      try {
        const response = await fetch(`/api/jobs/${job.id}`, { cache:"no-store" });
        if (!response.ok) return;
        const next = await response.json() as Job;
        setJob(next);
        if (next.status === "COMPLETED" && next.analysis_id) router.replace(`/analyses/${next.analysis_id}`);
      } catch {
        // jaringan gagal sementara, coba lagi pada tick berikutnya — tidak perlu state error baru
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [job.id,job.status,router]);
  return <div className="card stack" style={{maxWidth:720}}>
    <div className="row between"><strong>{job.status.replaceAll("_"," ")}</strong><span>{job.progress || 0}%</span></div>
    <div className="progress"><div style={{width:`${job.progress || 0}%`}}/></div>
    <p>{job.stage_message || "Menunggu…"}</p>
    {job.status === "FAILED" && <div className="error">{job.error_message_safe || "Analisis gagal"}</div>}
    {job.status === "COMPLETED" && job.analysis_id && <button type="button" className="button" onClick={()=>router.push(`/analyses/${job.analysis_id}`)}>Buka hasil</button>}
  </div>;
}
