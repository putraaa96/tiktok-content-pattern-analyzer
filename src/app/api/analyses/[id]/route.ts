import { NextResponse } from "next/server";
import { analysisRepo } from "@/lib/db/repositories";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const analysis = analysisRepo.get(id);
  return analysis ? NextResponse.json(analysis) : NextResponse.json({ error: "Analisis tidak ditemukan" }, { status: 404 });
}
