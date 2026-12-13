import { NextRequest,NextResponse } from "next/server";
import { collectionRepo } from "@/lib/db/repositories";

export const dynamic="force-dynamic";
export function GET(){return NextResponse.json(collectionRepo.list());}
export async function POST(request:NextRequest){const body=await request.json() as {name?:string;description?:string};if(!body.name?.trim())return NextResponse.json({error:"Nama wajib diisi"},{status:400});return NextResponse.json({id:collectionRepo.create(body.name.trim(),body.description||"")},{status:201});}
