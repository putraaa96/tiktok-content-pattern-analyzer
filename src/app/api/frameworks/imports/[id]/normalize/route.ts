import { NextResponse } from "next/server";
import { normalizeFrameworkImport } from "@/lib/frameworks/service";
import { safeError } from "@/lib/utils";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return NextResponse.json(await normalizeFrameworkImport(id));
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}
