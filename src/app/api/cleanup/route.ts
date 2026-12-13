import { NextResponse } from "next/server";
import { cleanupExpiredMedia } from "@/lib/storage";

export async function POST() { return NextResponse.json(await cleanupExpiredMedia()); }
