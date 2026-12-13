import { NextRequest,NextResponse } from "next/server";
import { collectionRepo } from "@/lib/db/repositories";
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){const {id}=await context.params;const body=await request.json() as {videoId?:string};if(!body.videoId)return NextResponse.json({error:"videoId wajib"},{status:400});collectionRepo.addVideo(id,body.videoId);return NextResponse.json({ok:true});}
