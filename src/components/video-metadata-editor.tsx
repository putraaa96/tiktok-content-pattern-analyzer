"use client";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";

export function VideoMetadataEditor({videoId}:{videoId:string}) {
  const router=useRouter();
  const [tags,setTags]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{fetch(`/api/videos/${videoId}/tags`).then(r=>r.json()).then((rows:Array<{name:string;source:string}>)=>setTags(rows.filter(r=>r.source==="manual").map(r=>r.name).join(", ")));},[videoId]);
  async function saveTags(){setBusy(true);setError("");setMessage("");try{const response=await fetch(`/api/videos/${videoId}/tags`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({tags:tags.split(",")})});const body=await response.json().catch(()=>({}));if(!response.ok)throw new Error(body.error||"Tag gagal disimpan");setMessage("Tag tersimpan");router.refresh();}catch(cause){setError(cause instanceof Error?cause.message:"Terjadi kesalahan");}finally{setBusy(false);}}
  async function saveMetrics(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    const form=event.currentTarget;
    try {
      const values=Object.fromEntries(new FormData(form));
      const response=await fetch(`/api/videos/${videoId}/metrics`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(values)});
      const body=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(body.error||"Snapshot gagal disimpan");
      setMessage("Snapshot metrik tersimpan");form.reset();router.refresh();
    } catch (cause) {
      setError(cause instanceof Error?cause.message:"Terjadi kesalahan");
    } finally {
      setBusy(false);
    }
  }
  return <div className="stack">
    <div className="field"><label>Tag manual (pisahkan koma)</label><div className="row"><input className="input" value={tags} onChange={e=>setTags(e.target.value)} placeholder="skincare, testimonial, problem-solution"/><button type="button" className="button secondary" onClick={saveTags} disabled={busy}>{busy?"Menyimpan…":"Simpan tag"}</button></div></div>
    <form className="stack" onSubmit={saveMetrics}>
      <label className="small">Snapshot metrik manual</label>
      <div className="grid grid-3">
        <input className="input" name="views" type="number" min="0" step="1" placeholder="Views"/>
        <input className="input" name="likes" type="number" min="0" step="1" placeholder="Likes"/>
        <input className="input" name="comments" type="number" min="0" step="1" placeholder="Comments"/>
        <input className="input" name="shares" type="number" min="0" step="1" placeholder="Shares"/>
        <input className="input" name="followers" type="number" min="0" step="1" placeholder="Followers"/>
        <input className="input" name="orders" type="number" min="0" step="1" placeholder="Orders"/>
        <input className="input" name="gmv" type="number" min="0" step="0.01" placeholder="GMV"/>
      </div>
      <button type="submit" className="button secondary" disabled={busy}>{busy?"Menyimpan…":"Simpan snapshot"}</button>
    </form>
    {message&&<div className="success">{message}</div>}{error&&<div className="error">{error}</div>}
  </div>;
}
