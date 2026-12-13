import { UploadAnalysisForm } from "@/components/upload-analysis-form";
import { frameworkRepo } from "@/lib/db/repositories";

export const dynamic = "force-dynamic";

export default function AnalyzePage() {
  const frameworks = frameworkRepo.listSelectableVersions().map((row) => ({
    id: String(row.id),
    name: String(row.framework_name),
    version: Number(row.version),
  }));
  return <><header className="page-head"><div><div className="eyebrow">Quick scan</div><h1>Analisis Video Baru</h1><p>Satu analisis menghasilkan evidence, score, transkrip, funnel, dan 3–5 brief adaptasi.</p></div></header><div className="card" style={{maxWidth:820}}><UploadAnalysisForm frameworks={frameworks}/></div></>;
}
