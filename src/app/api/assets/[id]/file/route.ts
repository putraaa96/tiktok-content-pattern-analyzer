import fs from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { assetRepo } from "@/lib/db/repositories";
export const dynamic = "force-dynamic";

// Path selalu dari database (bukan dari input), sehingga tidak ada path traversal.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = assetRepo.get(id);
  if (!asset) return NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 });
  try {
    const data = await fs.readFile(asset.file_path);
    return new NextResponse(new Uint8Array(data), { headers: { "Content-Type": asset.mime_type, "Cache-Control": "private, max-age=3600", "Content-Disposition": `inline; filename="${asset.id}"` } });
  } catch { return NextResponse.json({ error: "File aset hilang dari storage/assets" }, { status: 410 }); }
}
