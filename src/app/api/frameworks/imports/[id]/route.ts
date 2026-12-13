import { NextResponse } from "next/server";
import { getFrameworkImport } from "@/lib/frameworks/service";
import { safeError } from "@/lib/utils";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return NextResponse.json(getFrameworkImport(id));
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 404 });
  }
}
