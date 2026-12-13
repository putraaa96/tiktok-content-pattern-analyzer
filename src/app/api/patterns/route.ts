import { NextResponse } from "next/server";
import { listPatterns, refreshPatterns } from "@/lib/patterns";
import { safeError } from "@/lib/utils";

export const dynamic = "force-dynamic";
export function GET() { return NextResponse.json(listPatterns()); }
export function POST() {
  try { return NextResponse.json(refreshPatterns(), { status: 201 }); }
  catch (error) { return NextResponse.json({ error: safeError(error) }, { status: 400 }); }
}
