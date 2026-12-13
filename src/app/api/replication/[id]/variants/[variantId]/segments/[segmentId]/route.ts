import { NextRequest,NextResponse } from "next/server";
import { saveAndValidateAiSegment } from "@/lib/replication";
import { safeError } from "@/lib/utils";
export const dynamic="force-dynamic";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string;variantId:string;segmentId:string}>}){try{const {id,variantId,segmentId}=await params;const form=await request.formData();const file=form.get("video");if(!(file instanceof File))return NextResponse.json({error:"Video hasil Flow wajib diunggah"},{status:400});return NextResponse.json(await saveAndValidateAiSegment(id,variantId,segmentId,file));}catch(error){return NextResponse.json({error:safeError(error)},{status:400});}}
