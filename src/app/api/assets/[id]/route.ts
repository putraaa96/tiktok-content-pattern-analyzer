import { NextRequest, NextResponse } from "next/server";
import { assetRepo } from "@/lib/db/repositories";
import { cleanAssetName } from "@/lib/assets";
import { safeError } from "@/lib/utils";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    if (!assetRepo.rename(id, cleanAssetName(body?.name))) return NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: safeError(error) }, { status: 400 }); }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!assetRepo.archive(id)) return NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
