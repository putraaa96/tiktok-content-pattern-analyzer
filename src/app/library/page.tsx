import Link from "next/link";
import { videoRepo } from "@/lib/db/repositories";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";
export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string,string|undefined>> }) {
  const filters = await searchParams;
  const rows = videoRepo.list({ query:filters.q, funnel:filters.funnel, tag:filters.tag });
  return <><header className="page-head"><div><div className="eyebrow">Saved analyses</div><h1>Library Video</h1><p>Temukan hasil lama, filter funnel, dan hindari biaya analisis berulang.</p></div><a className="button secondary" href="/api/export">Export CSV</a></header>
    <form className="card row" style={{marginBottom:18}}><input className="input" style={{maxWidth:360}} name="q" defaultValue={filters.q} placeholder="Cari nama video atau kreator…"/><select className="select" style={{maxWidth:170}} name="funnel" defaultValue={filters.funnel}><option value="">Semua funnel</option><option>TOFU</option><option>MOFU</option><option>BOFU</option></select><input className="input" style={{maxWidth:200}} name="tag" defaultValue={filters.tag} placeholder="Tag…"/><button type="submit" className="button">Filter</button></form>
    <div className="table-wrap"><table><thead><tr><th>Video</th><th>Sumber</th><th>Analisis</th><th>Status</th><th>Dibuat</th><th></th></tr></thead><tbody>{rows.map((row)=><tr key={String(row.id)}><td><strong>{String(row.original_name || row.canonical_url || "TikTok video")}</strong></td><td>{String(row.source_type)}</td><td>{String(row.analysis_mode || "—")}</td><td><StatusBadge status={String(row.job_status || "Belum dianalisis")}/></td><td>{new Date(String(row.created_at)).toLocaleString("id-ID")}</td><td>{row.analysis_id ? <Link className="button secondary" href={`/analyses/${row.analysis_id}`}>Buka</Link> : "—"}</td></tr>)}</tbody></table>{!rows.length&&<div className="empty">Library masih kosong.</div>}</div>
  </>;
}
