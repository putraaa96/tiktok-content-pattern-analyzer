import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { replicationRepo } from "@/lib/db/repositories";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string;variantId:string}>}){const {id,variantId}=await params;const variant=replicationRepo.getAiVariant(id,variantId);if(!variant||variant.workflow_mode!=="ai"||variant.status!=="completed"||!variant.output_path)return NextResponse.json({error:"Output variant belum tersedia"},{status:404});try{const buffer=await fs.readFile(String(variant.output_path));const order=String(variant.variant_order).padStart(2,"0");return new Response(buffer,{headers:{"Content-Type":"video/mp4","Content-Length":String(buffer.length),"Content-Disposition":`attachment; filename="${id}-variant-${order}.mp4"`,"Cache-Control":"no-store"}});}catch{return NextResponse.json({error:"File output variant tidak ditemukan"},{status:404});}}
