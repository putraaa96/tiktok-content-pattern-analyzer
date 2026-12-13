import Link from "next/link";
import { assetRepo } from "@/lib/db/repositories";
import { AssetCard, AssetUploader } from "@/components/asset-library";
export const dynamic = "force-dynamic";

export default async function AssetsPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind: raw } = await searchParams;
  const kind = raw === "product" ? "product" : "talent";
  const assets = assetRepo.list(kind);
  const counts = { talent: assetRepo.list("talent").length, product: assetRepo.list("product").length };
  return <>
    <header className="page-head"><div><h1>Library Aset</h1><p>Simpan gambar talent dan produk sekali saja. Flow tidak menyimpan gambar, jadi aset ini yang nanti dilampirkan ke setiap generate.</p></div></header>
    <div className="tabs" role="tablist">
      <Link role="tab" aria-selected={kind === "talent"} href="/assets?kind=talent">Talent <span className="badge">{counts.talent}</span></Link>
      <Link role="tab" aria-selected={kind === "product"} href="/assets?kind=product">Produk <span className="badge">{counts.product}</span></Link>
    </div>
    <div className="stack">
      <AssetUploader kind={kind}/>
      {assets.length
        ? <div className="asset-grid">{assets.map((a) => <AssetCard key={a.id} asset={{ id: a.id, kind: a.kind, name: a.name, size_bytes: a.size_bytes, created_at: a.created_at }}/>)}</div>
        : <div className="card empty">Belum ada {kind === "talent" ? "talent" : "produk"}. Unggah gambar pertama di atas.</div>}
    </div>
  </>;
}
