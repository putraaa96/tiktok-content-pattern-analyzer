"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LegacyFrameworkNormalizeButton({ versionId }: { versionId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function createDraft() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/frameworks/versions/${versionId}/renormalize`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal membuat draft");
      router.push(`/frameworks?draft=${encodeURIComponent(data.id)}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membuat draft");
    } finally {
      setBusy(false);
    }
  }
  return <div className="stack"><button type="button" className="button secondary" onClick={createDraft} disabled={busy}>{busy ? "Menyiapkan…" : "Bedah ulang"}</button>{error && <span className="small error">{error}</span>}</div>;
}
