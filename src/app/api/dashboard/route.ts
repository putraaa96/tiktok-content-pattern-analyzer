import { NextResponse } from "next/server";
import { dashboardStats } from "@/lib/db/repositories";

export const dynamic = "force-dynamic";
export function GET() { return NextResponse.json(dashboardStats()); }
