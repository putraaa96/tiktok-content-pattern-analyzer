import type { VideoMetadata } from "@/lib/types";
import path from "node:path";

const VIDEO_EXTENSIONS=new Set(["mp4","mov","webm","mkv"]);
const VIDEO_MIME_TYPES=new Set(["video/mp4","video/quicktime","video/webm","video/x-matroska"]);

export interface ReplicationClipRules {
  expectedDuration:number;
  expectedWidth:number;
  expectedHeight:number;
  durationTolerance?:number;
}

export interface ReplicationClipValidation {
  valid:boolean;
  errors:string[];
  message:string;
}

export function replicationVariantSegmentsDirectory(storageRoot:string,projectId:string,variantOrder:number,join:path.PlatformPath["join"]=path.join):string{
  if(!/^[a-zA-Z0-9_-]+$/.test(projectId))throw new Error("ID project replikasi tidak valid");
  if(!Number.isInteger(variantOrder)||variantOrder<1)throw new Error("Urutan variant tidak valid");
  return join(storageRoot,"replication",projectId,"variants",String(variantOrder).padStart(2,"0"),"segments");
}

export function replicationVariantDirectory(storageRoot:string,projectId:string,variantOrder:number,join:path.PlatformPath["join"]=path.join):string{
  return join(replicationVariantSegmentsDirectory(storageRoot,projectId,variantOrder,join),"..");
}

export function aggregateAiProjectStatus(statuses:string[]):"ready"|"uploading"|"rendering"|"completed"|"failed"{
  if(statuses.length>0&&statuses.every((status)=>status==="completed"))return "completed";
  if(statuses.some((status)=>status==="rendering"))return "rendering";
  if(statuses.some((status)=>status==="failed"))return "failed";
  if(statuses.length>0&&statuses.every((status)=>["ready","completed"].includes(status)))return "ready";
  if(statuses.some((status)=>["uploading","ready","completed"].includes(status)))return "uploading";
  return "ready";
}

export function isSupportedReplicationUpload(fileName:string,mimeType:string):boolean{
  const extension=fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1]||"";
  return VIDEO_EXTENSIONS.has(extension)&&(!mimeType||VIDEO_MIME_TYPES.has(mimeType));
}

export function isSupportedProbeFormat(format:string):boolean{
  const values=new Set(format.toLowerCase().split(",").map((value)=>value.trim()));
  return ["mp4","mov","webm","matroska"].some((value)=>values.has(value));
}

export function validateReplicationClip(metadata:VideoMetadata,rules:ReplicationClipRules):ReplicationClipValidation{
  const tolerance=rules.durationTolerance??0.75; const errors:string[]=[];
  if(!Number.isFinite(metadata.duration)||metadata.duration<=0)errors.push("Durasi video tidak terbaca");
  else if(Math.abs(metadata.duration-rules.expectedDuration)>tolerance)errors.push(`Durasi ${metadata.duration.toFixed(2)}s; target ${rules.expectedDuration.toFixed(2)}s (toleransi ±${tolerance.toFixed(2)}s)`);
  if(metadata.width!==rules.expectedWidth||metadata.height!==rules.expectedHeight)errors.push(`Resolusi ${metadata.width}×${metadata.height}; wajib ${rules.expectedWidth}×${rules.expectedHeight}`);
  if(!isSupportedProbeFormat(metadata.format))errors.push(`Format ${metadata.format||"tidak diketahui"} tidak didukung; gunakan MP4, MOV, WebM, atau MKV`);
  return {valid:errors.length===0,errors,message:errors.length?errors.join(" · "):`Valid: ${metadata.duration.toFixed(2)}s · ${metadata.width}×${metadata.height} · ${metadata.format}`};
}

export function orderedSegmentPaths(segments:Array<{segmentOrder:number;uploadedPath:string|null;validationStatus:string}>):string[]{
  const sorted=[...segments].sort((a,b)=>a.segmentOrder-b.segmentOrder);
  if(!sorted.length)throw new Error("Variant tidak memiliki segmen");
  for(let index=0;index<sorted.length;index+=1){const segment=sorted[index];if(segment.segmentOrder!==index+1)throw new Error(`Urutan segmen tidak lengkap: posisi ${index+1} tidak ditemukan`);if(segment.validationStatus!=="valid"||!segment.uploadedPath)throw new Error(`Segmen ${segment.segmentOrder} belum valid`);}
  return sorted.map((segment)=>segment.uploadedPath!);
}
