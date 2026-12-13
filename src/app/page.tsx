import Link from "next/link";
import { dashboardStats } from "@/lib/db/repositories";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";
export default function DashboardPage() {
  const stats = dashboardStats();
  const totals = stats.totals as Record<string, number>;
  const usage = stats.usage as Record<string, number>;
  const funnelTotal = stats.funnel.reduce((sum, item) => sum + Number(item.value), 0) || 1;
  return <>
    <header className="page-head"><div><div className="eyebrow">Local workspace</div><h1>Content Intelligence Dashboard</h1><p>Pusat analisis, evidence, pola, dan brief replikasi video.</p></div><Link className="button" href="/analyze">+ Analisis Video</Link></header>
    <section className="grid grid-4">
      <div className="card metric"><span>Video tersimpan</span><strong>{totals.videos}</strong></div>
      <div className="card metric"><span>Analisis selesai</span><strong>{totals.analyses}</strong></div>
      <div className="card metric"><span>Job gagal</span><strong>{totals.failed_jobs}</strong></div>
      <div className="card metric"><span>Estimasi biaya bulan ini</span><strong>${Number(usage.estimated_cost_usd || 0).toFixed(3)}</strong></div>
    </section>
    <section className="grid grid-2" style={{marginTop:18}}>
      <div className="card"><div className="row between"><h2>Job terbaru</h2><Link href="/library" className="small muted">Lihat semua →</Link></div>
        <div className="stack">{stats.recentJobs.length ? stats.recentJobs.map((job) => <Link href={job.analysis_id ? `/analyses/${job.analysis_id}` : `/jobs/${job.id}`} className="row between card soft" key={String(job.id)}><div><strong>{String(job.original_name || "Video URL")}</strong><div className="small muted">{String(job.stage_message || "")}</div></div><StatusBadge status={String(job.status)}/></Link>) : <div className="empty">Belum ada job analisis.</div>}</div>
      </div>
      <div className="card"><h2>Distribusi funnel</h2><div className="stack">{stats.funnel.length ? stats.funnel.map((item) => <div key={String(item.name)}><div className="row between small"><span>{String(item.name)}</span><strong>{Number(item.value)} ({Math.round((Number(item.value)/funnelTotal)*100)}%)</strong></div><div className="progress"><div style={{width:`${Math.round((Number(item.value)/funnelTotal)*100)}%`}}/></div></div>) : <div className="empty">Pola funnel akan muncul setelah analisis pertama.</div>}</div></div>
    </section>
  </>;
}
