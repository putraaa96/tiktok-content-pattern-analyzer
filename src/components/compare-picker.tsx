"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ComparePicker({rows,initial}:{rows:Array<{id:string;label:string}>;initial:string[]}){
  const router=useRouter();const [selected,setSelected]=useState(initial);const [error,setError]=useState("");
  function toggle(id:string){setSelected((current)=>current.includes(id)?current.filter((item)=>item!==id):current.length>=4?(setError("Maksimal empat video"),current):[...current,id]);}
  return <div className="card stack" style={{marginBottom:18}}><div className="grid grid-2">{rows.map((row)=><label className="row" key={row.id}><input type="checkbox" checked={selected.includes(row.id)} onChange={()=>toggle(row.id)}/><span>{row.label}</span></label>)}</div>{error&&<div className="error">{error}</div>}<button type="button" className="button" disabled={selected.length<2} onClick={()=>router.push(`/compare?ids=${selected.join(",")}`)}>Bandingkan {selected.length} video</button></div>;
}
