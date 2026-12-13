import { NextResponse } from "next/server";
import { finalizeAiVariant } from "@/lib/replication";
import { safeError } from "@/lib/utils";
export const dynamic="force-dynamic";
export async function POST(_request:Request,{params}:{params:Promise<{id:string;variantId:string}>}){try{const {id,variantId}=await params;return NextResponse.json(await finalizeAiVariant(id,variantId));}catch(error){return NextResponse.json({error:safeError(error)},{status:400});}}
