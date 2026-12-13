"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const ANGLES=[
  ["source","Sama seperti konten sebelumnya"],["problem","Problem"],["proof","Proof"],["ugc_story","UGC story"],
  ["objection","Objection"],["demo","Demo"],["founder_pov","Founder POV"],
] as const;

type AssetOption={id:string;name:string};
export function ReplicationPlannerForm({analysisId,products,talents}:{analysisId:string;products:AssetOption[];talents:AssetOption[]}){
  const [productName,setProductName]=useState("");
  const router=useRouter(); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError("");
    try{const response=await fetch(`/api/analyses/${analysisId}/replications`,{method:"POST",body:new FormData(event.currentTarget)});const body=await response.json();if(!response.ok)throw new Error(body.error||"Planner gagal");router.push(`/replication/${body.id}`);}
    catch(cause){setError(cause instanceof Error?cause.message:"Planner gagal");setBusy(false);}
  }
  return <form className="card stack" onSubmit={submit}>
    <div><div className="eyebrow">AI replication planner</div><h2>Brief produk dan variasi</h2><p className="small">Gambar produk dikirim ke AI sebagai referensi visual kemasan; foto talent tidak dikirim ke AI dan hanya disimpan untuk dilampirkan ke Flow. Klaim tetap hanya boleh berasal dari USP dan fakta yang Anda isi.</p></div>
    <div className="grid grid-2"><div className="field"><label>Nama produk</label><input className="input" name="productName" required minLength={2} value={productName} onChange={(e)=>setProductName(e.target.value)}/></div><div className="field"><label htmlFor="product-asset">Produk dari Library Aset</label><select id="product-asset" className="select" name="productAssetId" required defaultValue="" disabled={!products.length} onChange={(e)=>{const p=products.find((item)=>item.id===e.target.value);if(p&&!productName.trim())setProductName(p.name);}}><option value="" disabled>{products.length?"Pilih produk…":"Belum ada produk"}</option>{products.map((p)=><option value={p.id} key={p.id}>{p.name}</option>)}</select></div></div>
    {!products.length&&<div className="error">Belum ada gambar produk. <Link href="/assets?kind=product" style={{textDecoration:"underline"}}>Unggah di Library Aset</Link> dulu, lalu kembali ke sini.</div>}
    <div className="field"><label htmlFor="talent-asset">Talent (opsional)</label><select id="talent-asset" className="select" name="talentAssetId" defaultValue=""><option value="">Tanpa talent</option>{talents.map((t)=><option value={t.id} key={t.id}>{t.name}</option>)}</select><span className="small muted">Aset disimpan pada setiap variant supaya script Flow tahu gambar mana yang dilampirkan. Kelola di <Link href="/assets" style={{textDecoration:"underline"}}>Library Aset</Link>.</span></div>
    <div className="field"><label>USP yang boleh dinyatakan</label><textarea className="textarea" name="usp" required placeholder="Manfaat/keunikan yang sudah Anda verifikasi."/></div>
    <div className="field"><label>Fakta terverifikasi tambahan (satu per baris)</label><textarea className="textarea" name="verifiedFacts" placeholder={'Isi bahan yang terverifikasi\nUkuran kemasan yang terverifikasi'}/></div>
    <div className="field"><label>Target audiens</label><textarea className="textarea" name="targetAudience" required placeholder="Siapa, situasi, kebutuhan, dan tingkat awareness."/></div>
    <div className="field"><label>Konteks tambahan (opsional)</label><textarea className="textarea" name="additionalContext" placeholder="Tone, batas visual, lokasi, talent, atau ketentuan brand."/></div>
    <div className="grid grid-2"><div className="field"><label>Durasi per video</label><select className="select" name="durationSeconds" defaultValue="30">{[10,20,30,60].map((value)=><option value={value} key={value}>{value} detik</option>)}</select></div><div className="field"><label>Jumlah replikasi</label><select className="select" name="variantCount" defaultValue="3">{[1,2,3,4,5,6].map((value)=><option value={value} key={value}>{value} video</option>)}</select></div></div>
    <fieldset className="field"><legend>Angle (boleh pilih beberapa)</legend><div className="row">{ANGLES.map(([value,label])=><label className="badge" key={value}><input type="checkbox" name="angles" value={value} defaultChecked={value==="source"}/> {label}</label>)}</div><span className="small muted">Variant dibagi round-robin secara merata. Jika jumlah video lebih banyak, planner wajib membedakan mekanisme kreatifnya.</span></fieldset>
    {error&&<div className="error">{error}</div>}<button type="submit" className="button" disabled={busy||!products.length}>{busy?"Menyusun batch plan…":"Buat prompt replikasi"}</button>
  </form>;
}
