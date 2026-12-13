import { NextResponse } from "next/server";
import { checkFfmpeg } from "@/lib/video";
import { env } from "@/lib/env";

export const runtime = "nodejs";

export async function GET() {
  const ffmpeg = await checkFfmpeg();
  return NextResponse.json({ ok: ffmpeg, node: process.version, ffmpeg, database: env.databasePath, vikeyConfigured: Boolean(env.vikeyApiKey && env.vikeyModel) });
}
