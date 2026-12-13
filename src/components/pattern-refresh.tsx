"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function PatternRefresh(){const [busy,setBusy]=useState(false);const [error,setError]=useState("");const router=useRouter();async function run(){setBusy(true);setError("");try{const response=await fetch("/api/patterns",{method:"POST"});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Gagal menghitung pattern");router.refresh();}catch(cause){setError(cause instanceof Error?cause.message:"Terjadi kesalahan");}finally{setBusy(false);}}return <div><button type="button" className="button" disabled={busy} onClick={run}>{busy?"Menghitung…":"Refresh Pattern"}</button>{error&&<div className="error" style={{marginTop:10,maxWidth:460}}>{error}</div>}</div>}
