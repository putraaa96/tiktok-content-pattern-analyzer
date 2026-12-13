import { notFound } from "next/navigation";
import { jobRepo } from "@/lib/db/repositories";
import { JobWatcher } from "@/components/job-watcher";

export const dynamic = "force-dynamic";
export default async function JobPage({ params }: { params: Promise<{ id:string }> }) {
  const { id } = await params;
  const job = jobRepo.get(id);
  if (!job) notFound();
  return <><header className="page-head"><div><div className="eyebrow">Background job</div><h1>Analisis sedang berjalan</h1><p>Kamu boleh membiarkan halaman ini terbuka. Status diperbarui otomatis.</p></div></header><JobWatcher initial={JSON.parse(JSON.stringify(job))}/></>;
}