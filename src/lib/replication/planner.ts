import type { AnalysisResult } from "@/lib/types";
import type { FrameworkContract } from "@/lib/frameworks/contracts";
import { env } from "@/lib/env";
import { generateJsonWithVikey } from "@/lib/ai/vikey";
import { buildReplicationPlannerPrompt } from "./planner-prompt";
import {
  allocateAngles, injectFixedGenerationSections, makePlannerBatches, replicationPlanBatchSchema, replicationPlannerResponseSchema,
  validatePlannerBatch, validateReplicationClaims, type ReplicationAngle, type ReplicationPlanBatch,
} from "./planner-schema";

export interface GenerateReplicationPlanInput {
  analysis:AnalysisResult; contract:FrameworkContract|null; productName:string; productImagePath:string; productImageMimeType:string;
  usp:string; verifiedFacts:string[]; targetAudience:string; additionalContext:string; durationSeconds:number;
  variantCount:number; selectedAngles:ReplicationAngle[]; talentName?:string|null;
}

export interface PlannerUsage {inputTokens:number;outputTokens:number;thinkingTokens:number;latencyMs:number;estimatedCostUsd:number;}

export async function generateReplicationPlan(input:GenerateReplicationPlanInput):Promise<{plan:ReplicationPlanBatch;usages:PlannerUsage[];model:string}>{
  const model=env.vikeyReplicationModel;
  const angleByOrder=allocateAngles(input.variantCount,input.selectedAngles);
  const batches=makePlannerBatches(input.variantCount,input.durationSeconds);
  const variants:ReplicationPlanBatch["variants"]=[]; const usages:PlannerUsage[]=[];
  const allowedClaims=[input.productName,input.usp,...input.verifiedFacts].join("\n");
  for(const variantOrders of batches){
    const prompt=buildReplicationPlannerPrompt({...input,variantOrders,angleByOrder});
    const spec={variantOrders,angleByOrder,durationSeconds:input.durationSeconds,contract:input.contract};
    const result=await generateJsonWithVikey({
      prompt,model,responseJsonSchema:replicationPlannerResponseSchema,maxOutputTokens:65_536,temperature:0.55,
      inlineImages:[{filePath:input.productImagePath,mimeType:input.productImageMimeType}],
      validateResult:(raw)=>{
        injectFixedGenerationSections(raw,input.productName,input.talentName);
        const errors=validatePlannerBatch(raw,spec); const parsed=replicationPlanBatchSchema.safeParse(raw);
        return parsed.success?[...errors,...validateReplicationClaims(parsed.data,allowedClaims)]:errors;
      },
    });
    const batch=replicationPlanBatchSchema.parse(result.result); variants.push(...batch.variants); usages.push(result);
  }
  variants.sort((a,b)=>a.variantOrder-b.variantOrder);
  const allKeys=variants.map((item)=>item.differentiationKey.trim().toLowerCase());
  if(new Set(allKeys).size!==allKeys.length)throw new Error("Planner menghasilkan differentiationKey duplikat antar batch; jalankan ulang dengan konteks angle yang lebih beragam");
  return {plan:{schemaVersion:"1.0.0",variants},usages,model};
}
