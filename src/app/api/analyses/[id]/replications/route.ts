import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { analysisRepo,assetRepo,replicationRepo,telemetryRepo } from "@/lib/db/repositories";
import { frameworkContractSchema } from "@/lib/frameworks/contracts";
import { env } from "@/lib/env";
import { generateReplicationPlan } from "@/lib/replication/planner";
import { REPLICATION_ANGLES,REPLICATION_DURATIONS,REPLICATION_PLANNER_PROMPT_VERSION,REPLICATION_PLANNER_SCHEMA_VERSION } from "@/lib/replication/planner-schema";
import fs from "node:fs/promises";
import { id,safeError,safeJson } from "@/lib/utils";

export const dynamic="force-dynamic";
export const maxDuration=300;

const formSchema=z.object({
  productName:z.string().trim().min(2).max(120),usp:z.string().trim().min(3).max(3_000),targetAudience:z.string().trim().min(3).max(1_500),
  additionalContext:z.string().trim().max(3_000),durationSeconds:z.number().refine((value)=>REPLICATION_DURATIONS.includes(value as never),"Durasi harus 10, 20, 30, atau 60 detik"),
  variantCount:z.number().int().min(1).max(6),selectedAngles:z.array(z.enum(REPLICATION_ANGLES)).min(1),verifiedFacts:z.array(z.string().trim().min(1).max(500)).max(30),
});

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
  const {id:analysisId}=await params; const analysis=analysisRepo.get(analysisId);
  if(!analysis)return NextResponse.json({error:"Analisis sumber tidak ditemukan"},{status:404});
  let projectId="";
  try{
    const form=await request.formData();
    const product=assetRepo.get(String(form.get("productAssetId")||""));
    if(!product||product.kind!=="product"||product.archived_at)return NextResponse.json({error:"Pilih produk dari Library Aset"},{status:400});
    const talentId=String(form.get("talentAssetId")||""); const talent=talentId?assetRepo.get(talentId):undefined;
    if(talentId&&(!talent||talent.kind!=="talent"||talent.archived_at))return NextResponse.json({error:"Talent tidak valid atau sudah diarsipkan"},{status:400});
    await fs.access(product.file_path).catch(()=>{throw new Error("File gambar produk hilang dari storage/assets; unggah ulang di Library Aset")});
    const input=formSchema.parse({
      productName:String(form.get("productName")||""),usp:String(form.get("usp")||""),targetAudience:String(form.get("targetAudience")||""),additionalContext:String(form.get("additionalContext")||""),
      durationSeconds:Number(form.get("durationSeconds")),variantCount:Number(form.get("variantCount")),selectedAngles:form.getAll("angles").map(String),
      verifiedFacts:String(form.get("verifiedFacts")||"").split(/\r?\n/).map((item)=>item.trim()).filter(Boolean),
    });
    const contractCandidate=safeJson(String(analysis.framework_contract_json||""),null); const parsedContract=frameworkContractSchema.safeParse(contractCandidate);
    const contract=parsedContract.success?parsedContract.data:null;
    if(analysis.result.frameworkContext.applied&&!contract)throw new Error("Analisis memakai framework tetapi contract tidak tersedia; bedah ulang framework sebelum merencanakan replikasi");
    projectId=id("rep_"); const imageSaved={path:product.file_path,sha256:product.sha256,mimeType:product.mime_type};
    const name=`${input.productName} · ${String(analysis.original_name||"Replikasi AI")}`.slice(0,180);
    replicationRepo.createAi({projectId,videoId:String(analysis.video_id),analysisId,name,productName:input.productName,productImagePath:imageSaved.path,productImageSha256:imageSaved.sha256,productImageMimeType:imageSaved.mimeType,usp:input.usp,verifiedFacts:input.verifiedFacts,targetAudience:input.targetAudience,additionalContext:input.additionalContext,durationSeconds:input.durationSeconds,variantCount:input.variantCount,selectedAngles:input.selectedAngles,plannerModel:env.vikeyReplicationModel,plannerPromptVersion:REPLICATION_PLANNER_PROMPT_VERSION,plannerSchemaVersion:REPLICATION_PLANNER_SCHEMA_VERSION});
    const generated=await generateReplicationPlan({analysis:analysis.result,contract,productName:input.productName,productImagePath:imageSaved.path,productImageMimeType:imageSaved.mimeType,usp:input.usp,verifiedFacts:input.verifiedFacts,targetAudience:input.targetAudience,additionalContext:input.additionalContext,durationSeconds:input.durationSeconds,variantCount:input.variantCount,selectedAngles:input.selectedAngles,talentName:talent?.name??null});
    generated.usages.forEach((usage)=>telemetryRepo.record({entityType:"replication_project",entityId:projectId,event:"replication_plan_batch",model:generated.model,inputTokens:usage.inputTokens,outputTokens:usage.outputTokens,thinkingTokens:usage.thinkingTokens,latencyMs:usage.latencyMs,cost:usage.estimatedCostUsd}));
    replicationRepo.saveAiPlan(projectId,generated.plan);
    assetRepo.assignToProject(projectId,talent?.id??null,product.id);
    return NextResponse.json({id:projectId},{status:201});
  }catch(error){const message=safeError(error);if(projectId){const existing=replicationRepo.get(projectId);if(existing)replicationRepo.failAiPlan(projectId,message);}return NextResponse.json({error:message},{status:400});}
}
