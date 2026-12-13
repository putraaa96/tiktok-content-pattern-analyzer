import { NextRequest,NextResponse } from "next/server";
import { replicationRepo } from "@/lib/db/repositories";
import { safeError } from "@/lib/utils";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json(replicationRepo.list());}
export async function POST(request:NextRequest){try{const body=await request.json() as {name?:string;videoId?:string;analysisId?:string;durations?:number[];instructions?:string[]};if(!body.name||!body.durations?.length)return NextResponse.json({error:"Nama dan durasi segment wajib"},{status:400});return NextResponse.json(replicationRepo.create({name:body.name,videoId:body.videoId,analysisId:body.analysisId,durations:body.durations,instructions:body.instructions}),{status:201});}catch(error){return NextResponse.json({error:safeError(error)},{status:400});}}
