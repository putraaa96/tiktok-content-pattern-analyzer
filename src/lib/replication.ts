import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";
import { replicationRepo } from "@/lib/db/repositories";
import { concatSegments, probeVideo } from "@/lib/video";
import { id, sanitizeFilename, safeError } from "@/lib/utils";
import { isSupportedReplicationUpload,orderedSegmentPaths,replicationVariantDirectory,replicationVariantSegmentsDirectory,validateReplicationClip } from "@/lib/replication/media-validation";
import { removeFileQuietly } from "@/lib/storage";

export async function saveAndValidateSegment(projectId:string,segmentId:string,file:File){
  const project=replicationRepo.get(projectId); if(!project) throw new Error("Project replication tidak ditemukan");
  const segment=(project.segments as Array<Record<string,unknown>>).find((item)=>item.id===segmentId); if(!segment) throw new Error("Segment tidak ditemukan");
  const directory=path.join(env.storageRoot,"replication",projectId); await fs.mkdir(directory,{recursive:true});
  const destination=path.join(directory,`${String(segment.segment_order).padStart(2,"0")}-${id()}-${sanitizeFilename(file.name)}`);
  await fs.writeFile(destination,Buffer.from(await file.arrayBuffer()),{flag:"wx"});
  const metadata=await probeVideo(destination); const durationDelta=Math.abs(metadata.duration-Number(segment.expected_duration));
  const valid=durationDelta<=0.75 && metadata.width>0 && metadata.height>0;
  const message=valid?"Durasi dan format valid":`Durasi ${metadata.duration.toFixed(2)}s; target ${Number(segment.expected_duration).toFixed(2)}s (toleransi 0,75s)`;
  replicationRepo.updateSegment(segmentId,{path:destination,duration:metadata.duration,width:metadata.width,height:metadata.height,format:metadata.format,valid,message});
  replicationRepo.setStatus(projectId,"uploading");
  return {valid,message,metadata};
}

export async function saveAndValidateAiSegment(projectId:string,variantId:string,segmentId:string,file:File){
  const target=replicationRepo.getAiUploadTarget(projectId,variantId,segmentId);if(!target||target.workflow_mode!=="ai")throw new Error("Segmen AI replication tidak ditemukan pada project dan variant tersebut");
  if(!isSupportedReplicationUpload(file.name,file.type))throw new Error("Format hasil Flow harus MP4, MOV, WebM, atau MKV");
  if(file.size<=0)throw new Error("File hasil Flow kosong");
  if(file.size>env.maxUploadMb*1024*1024)throw new Error(`Ukuran video maksimal ${env.maxUploadMb} MB`);
  const directory=replicationVariantSegmentsDirectory(env.storageRoot,projectId,Number(target.variant_order));await fs.mkdir(directory,{recursive:true});
  const destination=path.join(directory,`${String(target.segment_order).padStart(2,"0")}-${id()}-${sanitizeFilename(file.name)}`);
  await fs.writeFile(destination,Buffer.from(await file.arrayBuffer()),{flag:"wx"});
  try{
    const metadata=await probeVideo(destination);const validation=validateReplicationClip(metadata,{expectedDuration:Number(target.expected_duration),expectedWidth:Number(target.expected_width),expectedHeight:Number(target.expected_height)});
    const previousPath=target.uploaded_path?String(target.uploaded_path):null;const previousOutput=target.variant_output_path?String(target.variant_output_path):null;
    replicationRepo.updateAiSegment(segmentId,{path:destination,duration:metadata.duration,width:metadata.width,height:metadata.height,format:metadata.format,valid:validation.valid,message:validation.message});
    replicationRepo.invalidateAiVariant(variantId);replicationRepo.refreshAiUploadStatuses(projectId);
    if(previousPath&&previousPath!==destination)await removeFileQuietly(previousPath);if(previousOutput)await removeFileQuietly(previousOutput);
    return {...validation,metadata};
  }catch(error){await removeFileQuietly(destination);throw error;}
}

export async function finalizeReplication(projectId:string){
  const project=replicationRepo.get(projectId); if(!project) throw new Error("Project tidak ditemukan");
  const segments=project.segments as Array<Record<string,unknown>>;
  if(!segments.length||segments.some((item)=>item.validation_status!=="valid"||!item.uploaded_path)) throw new Error("Semua segment harus valid sebelum digabung");
  const directory=path.join(env.storageRoot,"replication",projectId); const output=path.join(directory,"final-output.mp4");
  replicationRepo.setStatus(projectId,"rendering");
  try{ await concatSegments(segments.map((item)=>String(item.uploaded_path)),output); replicationRepo.setStatus(projectId,"completed",output); return output; }
  catch(error){replicationRepo.setStatus(projectId,"failed",undefined,safeError(error));throw error;}
}

export async function finalizeAiVariant(projectId:string,variantId:string){
  const variant=replicationRepo.getAiVariant(projectId,variantId);if(!variant||variant.workflow_mode!=="ai")throw new Error("AI variant tidak ditemukan");
  const rows=replicationRepo.getAiVariantSegments(variantId);const segments=rows.map((row)=>({segmentOrder:Number(row.segment_order),uploadedPath:row.uploaded_path?String(row.uploaded_path):null,validationStatus:String(row.validation_status),expectedDuration:Number(row.expected_duration)}));
  const files=orderedSegmentPaths(segments);if(!replicationRepo.claimAiVariantRender(projectId,variantId))throw new Error("Variant belum siap atau sedang difinalisasi");
  const directory=replicationVariantDirectory(env.storageRoot,projectId,Number(variant.variant_order));const output=path.join(directory,`final-variant-${String(variant.variant_order).padStart(2,"0")}.mp4`);
  try{
    await fs.mkdir(directory,{recursive:true});
    for(let index=0;index<files.length;index+=1){await fs.access(files[index]);const metadata=await probeVideo(files[index]);const validation=validateReplicationClip(metadata,{expectedDuration:segments[index].expectedDuration,expectedWidth:Number(variant.expected_width),expectedHeight:Number(variant.expected_height)});if(!validation.valid)throw new Error(`Segmen ${index+1} berubah atau tidak lagi valid: ${validation.message}`);}
    await concatSegments(files,output);const outputMetadata=await probeVideo(output);const expectedDuration=segments.reduce((total,item)=>total+item.expectedDuration,0);const outputValidation=validateReplicationClip(outputMetadata,{expectedDuration,expectedWidth:Number(variant.expected_width),expectedHeight:Number(variant.expected_height),durationTolerance:Math.max(1,segments.length*0.25)});if(!outputValidation.valid)throw new Error(`Output final gagal verifikasi: ${outputValidation.message}`);
    replicationRepo.completeAiVariant(projectId,variantId,output);return {output,metadata:outputMetadata};
  }catch(error){await removeFileQuietly(output);replicationRepo.failAiVariant(projectId,variantId,safeError(error));throw error;}
}
