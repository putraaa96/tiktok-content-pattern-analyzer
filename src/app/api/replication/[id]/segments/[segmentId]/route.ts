import { NextRequest,NextResponse } from "next/server";
import { saveAndValidateSegment } from "@/lib/replication";
import { safeError } from "@/lib/utils";
export async function POST(request:NextRequest,context:{params:Promise<{id:string;segmentId:string}>}){try{const {id,segmentId}=await context.params;const form=await request.formData();const file=form.get("video");if(!(file instanceof File))return NextResponse.json({error:"Video wajib"},{status:400});return NextResponse.json(await saveAndValidateSegment(id,segmentId,file));}catch(error){return NextResponse.json({error:safeError(error)},{status:400});}}
