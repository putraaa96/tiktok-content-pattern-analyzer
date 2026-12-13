import { NextResponse } from "next/server";
import { frameworkRepo } from "@/lib/db/repositories";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const enabled = frameworkRepo.enable(id);
  if (!enabled) return NextResponse.json({ error: "Framework tidak ditemukan" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
