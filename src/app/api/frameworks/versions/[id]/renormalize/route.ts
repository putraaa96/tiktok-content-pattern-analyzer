import { NextResponse } from "next/server";
import { createFrameworkImportFromVersion } from "@/lib/frameworks/service";
import { safeError } from "@/lib/utils";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return NextResponse.json(createFrameworkImportFromVersion(id), { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}
