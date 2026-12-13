import { NextRequest, NextResponse } from "next/server";
import { assetRepo } from "@/lib/db/repositories";
import { cleanAssetName, createAsset, parseAssetKind, publicAsset } from "@/lib/assets";
import { safeError } from "@/lib/utils";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const raw = request.nextUrl.searchParams.get("kind");
    const kind = raw ? parseAssetKind(raw) : undefined;
    return NextResponse.json({ assets: assetRepo.list(kind).map(publicAsset) });
  } catch (error) { return NextResponse.json({ error: safeError(error) }, { status: 400 }); }
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "File gambar wajib diunggah" }, { status: 400 });
    const asset = await createAsset(parseAssetKind(form.get("kind")), cleanAssetName(form.get("name")), file);
    return NextResponse.json(publicAsset(asset), { status: 201 });
  } catch (error) { return NextResponse.json({ error: safeError(error) }, { status: 400 }); }
}
