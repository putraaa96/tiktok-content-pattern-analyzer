import { NextRequest, NextResponse } from "next/server";
import { createFrameworkImport, listPendingFrameworkImports } from "@/lib/frameworks/service";
import { safeError } from "@/lib/utils";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(listPendingFrameworkImports());
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const draft = await createFrameworkImport({
        name: String(form.get("name") || ""),
        description: String(form.get("description") || ""),
        file: file instanceof File && file.size > 0 ? file : undefined,
        text: String(form.get("text") || "") || undefined,
      });
      return NextResponse.json(draft, { status: 201 });
    }
    const body = await request.json() as { name?: string; description?: string; text?: string };
    const draft = await createFrameworkImport({ name: body.name || "", description: body.description, text: body.text });
    return NextResponse.json(draft, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}
