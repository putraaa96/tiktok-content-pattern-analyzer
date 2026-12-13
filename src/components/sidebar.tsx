"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, Clapperboard, FileSearch, FolderKanban, Images, Layers3, Library, ListPlus, Settings, Sparkles } from "lucide-react";

const groups = [
  { label: "Workspace", items: [["/", "Dashboard", BarChart3], ["/analyze", "Analisis Baru", Sparkles], ["/bulk", "Bulk URL", ListPlus]] },
  { label: "Pustaka", items: [["/library", "Library", Library], ["/collections", "Collection", FolderKanban], ["/compare", "Perbandingan", Boxes], ["/patterns", "Pattern", FileSearch]] },
  { label: "Produksi", items: [["/frameworks", "Framework", Layers3], ["/assets", "Library Aset", Images], ["/replication", "Replication", Clapperboard]] },
  { label: "Sistem", items: [["/settings", "Pengaturan", Settings]] },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));
  return <aside className="sidebar">
    <Link href="/" className="brand"><div className="brand-mark">TP</div><div><strong>TikTok Pattern</strong><span>Local Analyzer</span></div></Link>
    <nav aria-label="Navigasi utama">{groups.map((g) => <div className="nav-group" key={g.label}>
      <div className="nav-label">{g.label}</div>
      <div className="nav">{g.items.map(([href, label, Icon]) => <Link href={href} key={href} aria-current={isActive(href) ? "page" : undefined}><Icon size={16} strokeWidth={1.75}/>{label}</Link>)}</div>
    </div>)}</nav>
  </aside>;
}
