import { NextResponse } from "next/server";
import { jobRepo } from "@/lib/db/repositories";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const job = jobRepo.get(id);
  return job ? NextResponse.json(job) : NextResponse.json({ error: "Job tidak ditemukan" }, { status: 404 });
}
