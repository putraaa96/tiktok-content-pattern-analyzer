import { NextRequest,NextResponse } from "next/server";import { tagRepo } from "@/lib/db/repositories";
export async function GET(_request:Request,context:{params:Promise<{id:string}>}){const {id}=await context.params;return NextResponse.json(tagRepo.forVideo(id));}
export async function PUT(request:NextRequest,context:{params:Promise<{id:string}>}){const {id}=await context.params;const body=await request.json() as {tags?:string[]};return NextResponse.json(tagRepo.replaceManual(id,body.tags||[]));}
