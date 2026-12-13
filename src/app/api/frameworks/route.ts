import { NextRequest, NextResponse } from "next/server";
import { frameworkRepo } from "@/lib/db/repositories";
import { createFrameworkImport } from "@/lib/frameworks/service";
import { safeError } from "@/lib/utils";

export const dynamic = "force-dynamic";
export function GET() { return NextResponse.json(frameworkRepo.list()); }

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { name?: string; description?: string; content?: string; text?: string };
    if (!body.name?.trim() || !(body.text || body.content)?.trim()) return NextResponse.json({ error: "Nama dan isi framework wajib diisi" }, { status: 400 });
    const draft = await createFrameworkImport({ name: body.name, description: body.description, text: body.text || body.content });
    return NextResponse.json(draft, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}
