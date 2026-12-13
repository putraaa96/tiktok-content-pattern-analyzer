import { z } from "zod";
import type { FrameworkContract } from "@/lib/frameworks/contracts";

export const REPLICATION_ANGLES = ["source","problem","proof","ugc_story","objection","demo","founder_pov"] as const;
export type ReplicationAngle = (typeof REPLICATION_ANGLES)[number];
export const REPLICATION_DURATIONS = [10,20,30,60] as const;
export const REPLICATION_PLANNER_SCHEMA_VERSION = "1.0.0" as const;
export const REPLICATION_PLANNER_PROMPT_VERSION = "replication-planner-id-v2" as const;
export const MAX_SEGMENTS_PER_BATCH = 12;

export const replicationPlanSegmentSchema = z.object({
  segmentOrder:z.number().int().positive(), startSecond:z.number().nonnegative(), endSecond:z.number().positive(), durationSeconds:z.number().positive().max(10),
  purpose:z.string().trim().min(1).max(500), constructRefs:z.array(z.string()), sourcePatternRefs:z.array(z.string()),
  visualDirection:z.string().trim().min(1).max(3_000), shotSequence:z.array(z.string()), voiceOver:z.string().max(2_000),
  textOverlay:z.string().max(1_000), audioDirection:z.string().max(1_000), transitionToNext:z.string().max(1_000), endState:z.string().max(1_000),
  generationPrompt:z.string().trim().min(1).max(12_000), negativePrompt:z.string().trim().min(1).max(4_000),
}).strip();

export const replicationPlanVariantSchema = z.object({
  variantOrder:z.number().int().positive(), assignedAngle:z.enum(REPLICATION_ANGLES), conceptTitle:z.string().trim().min(1).max(300),
  differentiationKey:z.string().trim().min(1).max(500),
  variationSignature:z.object({hookMechanism:z.string(),narrativeStructure:z.string(),proofMechanism:z.string(),visualStyle:z.string(),ctaStrategy:z.string()}).strip(),
  continuityBible:z.object({talent:z.string(),product:z.string(),location:z.string(),wardrobe:z.string(),lighting:z.string(),camera:z.string(),audio:z.string()}).strip(),
  creativeStrategy:z.string().trim().min(1).max(3_000), retainedPatterns:z.array(z.string()), changedElements:z.array(z.string()),
  segments:z.array(replicationPlanSegmentSchema),
}).strip();

export const replicationPlanBatchSchema = z.object({
  schemaVersion:z.literal(REPLICATION_PLANNER_SCHEMA_VERSION), variants:z.array(replicationPlanVariantSchema),
}).strip();

export type ReplicationPlanSegment = z.infer<typeof replicationPlanSegmentSchema>;
export type ReplicationPlanVariant = z.infer<typeof replicationPlanVariantSchema>;
export type ReplicationPlanBatch = z.infer<typeof replicationPlanBatchSchema>;

const stringArray={type:"array",items:{type:"string"}};
export const replicationPlannerResponseSchema: Record<string,unknown>={
  type:"object",required:["schemaVersion","variants"],properties:{
    schemaVersion:{type:"string"},variants:{type:"array",items:{type:"object",required:["variantOrder","assignedAngle","conceptTitle","differentiationKey","variationSignature","continuityBible","creativeStrategy","retainedPatterns","changedElements","segments"],properties:{
      variantOrder:{type:"number"},assignedAngle:{type:"string",enum:[...REPLICATION_ANGLES]},conceptTitle:{type:"string"},differentiationKey:{type:"string"},
      variationSignature:{type:"object",required:["hookMechanism","narrativeStructure","proofMechanism","visualStyle","ctaStrategy"],properties:{hookMechanism:{type:"string"},narrativeStructure:{type:"string"},proofMechanism:{type:"string"},visualStyle:{type:"string"},ctaStrategy:{type:"string"}}},
      continuityBible:{type:"object",required:["talent","product","location","wardrobe","lighting","camera","audio"],properties:{talent:{type:"string"},product:{type:"string"},location:{type:"string"},wardrobe:{type:"string"},lighting:{type:"string"},camera:{type:"string"},audio:{type:"string"}}},
      creativeStrategy:{type:"string"},retainedPatterns:stringArray,changedElements:stringArray,
      segments:{type:"array",items:{type:"object",required:["segmentOrder","startSecond","endSecond","durationSeconds","purpose","constructRefs","sourcePatternRefs","visualDirection","shotSequence","voiceOver","textOverlay","audioDirection","transitionToNext","endState","generationPrompt","negativePrompt"],properties:{
        segmentOrder:{type:"number"},startSecond:{type:"number"},endSecond:{type:"number"},durationSeconds:{type:"number"},purpose:{type:"string"},constructRefs:stringArray,sourcePatternRefs:stringArray,visualDirection:{type:"string"},shotSequence:stringArray,voiceOver:{type:"string"},textOverlay:{type:"string"},audioDirection:{type:"string"},transitionToNext:{type:"string"},endState:{type:"string"},generationPrompt:{type:"string"},negativePrompt:{type:"string"},
      }}},
    }}},
  },
};

export interface PlannerBatchSpec { variantOrders:number[]; angleByOrder:Record<number,ReplicationAngle>; durationSeconds:number; contract:FrameworkContract|null; }

export function segmentCountForDuration(durationSeconds:number):number{return Math.ceil(durationSeconds/10);}

export function makePlannerBatches(variantCount:number,durationSeconds:number):number[][]{
  const perVariant=segmentCountForDuration(durationSeconds);
  const perBatch=Math.max(1,Math.floor(MAX_SEGMENTS_PER_BATCH/perVariant));
  const orders=Array.from({length:variantCount},(_,index)=>index+1); const batches:number[][]=[];
  for(let index=0;index<orders.length;index+=perBatch)batches.push(orders.slice(index,index+perBatch));
  return batches;
}

export function allocateAngles(variantCount:number,angles:ReplicationAngle[]):Record<number,ReplicationAngle>{
  const safe=angles.length?angles:["source"];
  return Object.fromEntries(Array.from({length:variantCount},(_,index)=>[index+1,safe[index%safe.length]])) as Record<number,ReplicationAngle>;
}

export function countWords(value:string):number{return (value.trim().match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)||[]).length;}

const PROMPT_SECTIONS=["[FORMAT VIDEO]","[REFERENSI PRODUK]","[CONTINUITY]","[DESKRIPSI SCENE]","[URUTAN SHOT]","[DIALOG ATAU VOICE-OVER]","[ENDING]","[LARANGAN VISUAL]","[LARANGAN KUALITAS]"];

export const FIXED_LARANGAN_VISUAL_TEXT =
  "Jangan menambahkan subtitle otomatis, tulisan, caption, stiker, ikon keranjang kuning, tanda panah, watermark, elemen grafis, atau produk tambahan. Text overlay ditambahkan terpisah saat editing.";

export const FIXED_LARANGAN_KUALITAS_TEXT =
  "Jangan mengubah wajah talent, suara, pakaian, lokasi, lighting, warna produk, bentuk kemasan, logo, atau tulisan kemasan. Hindari jari berlebih, tangan cacat, wajah berubah, produk ganda, kemasan terdistorsi, tulisan acak, flicker, blur, dan jump cut.";

export function buildReferensiProdukSection(productName: string): string {
  const name = productName.trim() || "produk ini";
  return `Gambar produk terlampir ("${name}") wajib dipakai sebagai referensi visual utama. Logo, bentuk, warna, dan desain kemasan harus identik dengan gambar referensi di semua segmen.`;
}

export function buildContinuitySection(continuityBible: {
  talent: string; product: string; location: string; wardrobe: string; lighting: string; camera: string; audio: string;
}): string {
  return [
    `Talent: ${continuityBible.talent}`,
    `Produk: ${continuityBible.product}`,
    `Lokasi/background: ${continuityBible.location}`,
    `Wardrobe: ${continuityBible.wardrobe}`,
    `Lighting: ${continuityBible.lighting}`,
    `Kamera: ${continuityBible.camera}`,
    `Audio/karakter suara: ${continuityBible.audio}`,
    "Semua elemen di atas harus identik dengan segmen lain di variant yang sama.",
  ].join("\n");
}

function buildReferensiTalentSection(talentName: string): string {
  return `Foto talent \"${talentName}\" terlampir wajib dipakai sebagai referensi utama wajah, rambut, dan penampilan. Wajah dan penampilan harus identik dengan foto referensi di semua segmen. Nama karakter utama: ${talentName}.`;
}

function buildFixedSectionsBlock(productName: string, continuityBible: {
  talent: string; product: string; location: string; wardrobe: string; lighting: string; camera: string; audio: string;
}, talentName?: string | null): string {
  return [
    `[REFERENSI PRODUK]\n${buildReferensiProdukSection(productName)}`,
    ...(talentName ? [`[REFERENSI TALENT]\n${buildReferensiTalentSection(talentName)}`] : []),
    `[CONTINUITY]\n${buildContinuitySection(continuityBible)}`,
    `[LARANGAN VISUAL]\n${FIXED_LARANGAN_VISUAL_TEXT}`,
    `[LARANGAN KUALITAS]\n${FIXED_LARANGAN_KUALITAS_TEXT}`,
  ].join("\n\n");
}

// Mutasi in-place terhadap JSON mentah dari Gemini (sebelum di-zod-parse),
// supaya validatePlannerBatch() tetap memvalidasi generationPrompt yang
// LENGKAP (9 section utuh) seperti sebelumnya — tidak ada perubahan pada
// kontrak/skema yang dilihat pemanggil (planner.ts, dan akhirnya user).
// Kalau bentuk data tidak sesuai dugaan, fungsi ini diam-diam skip supaya
// validator normal yang melaporkan errornya (bukan error di sini).
export function injectFixedGenerationSections(raw: unknown, productName: string, talentName?: string | null): void {
  if (!raw || typeof raw !== "object") return;
  const variants = (raw as { variants?: unknown }).variants;
  if (!Array.isArray(variants)) return;
  for (const variant of variants) {
    if (!variant || typeof variant !== "object") continue;
    const continuityBible = (variant as { continuityBible?: unknown }).continuityBible;
    if (!continuityBible || typeof continuityBible !== "object") continue;
    const cb = continuityBible as Record<string, unknown>;
    const hasAllFields = ["talent", "product", "location", "wardrobe", "lighting", "camera", "audio"]
      .every((key) => typeof cb[key] === "string");
    if (!hasAllFields) continue;
    const fixedBlock = buildFixedSectionsBlock(productName, cb as {
      talent: string; product: string; location: string; wardrobe: string; lighting: string; camera: string; audio: string;
    }, talentName);
    const segments = (variant as { segments?: unknown }).segments;
    if (!Array.isArray(segments)) continue;
    for (const segment of segments) {
      if (!segment || typeof segment !== "object") continue;
      const seg = segment as Record<string, unknown>;
      if (typeof seg.generationPrompt !== "string") continue;
      // Idempotent: kalau bagian fixed sudah pernah ditempel (mis. pemanggilan
      // ulang validator pada attempt yang sama), jangan ditempel dobel.
      if (seg.generationPrompt.includes("[REFERENSI PRODUK]")) continue;
      seg.generationPrompt = `${seg.generationPrompt.trim()}\n\n${fixedBlock}`;
    }
  }
}

export function validatePlannerBatch(raw:unknown,spec:PlannerBatchSpec):string[]{
  const parsed=replicationPlanBatchSchema.safeParse(raw);
  if(!parsed.success)return parsed.error.issues.map((issue)=>`${issue.path.join(".")}: ${issue.message}`);
  const errors:string[]=[]; const expectedSegments=segmentCountForDuration(spec.durationSeconds);
  const expectedOrders=[...spec.variantOrders].sort((a,b)=>a-b); const actualOrders=parsed.data.variants.map((item)=>item.variantOrder).sort((a,b)=>a-b);
  if(JSON.stringify(actualOrders)!==JSON.stringify(expectedOrders))errors.push(`variantOrder wajib tepat ${expectedOrders.join(",")}`);
  const constructIds=new Set(spec.contract?.constructs.map((item)=>item.id)||[]);
  for(const variant of parsed.data.variants){
    if(spec.angleByOrder[variant.variantOrder]!==variant.assignedAngle)errors.push(`variant ${variant.variantOrder}: assignedAngle wajib ${spec.angleByOrder[variant.variantOrder]}`);
    if(variant.segments.length!==expectedSegments)errors.push(`variant ${variant.variantOrder}: wajib tepat ${expectedSegments} segmen`);
    variant.segments.forEach((segment,index)=>{
      const expectedStart=index*10; const expectedEnd=Math.min(spec.durationSeconds,(index+1)*10); const expectedDuration=expectedEnd-expectedStart;
      if(segment.segmentOrder!==index+1)errors.push(`variant ${variant.variantOrder}: urutan segmen tidak berurutan`);
      if(segment.startSecond!==expectedStart||segment.endSecond!==expectedEnd||segment.durationSeconds!==expectedDuration)errors.push(`variant ${variant.variantOrder} segmen ${index+1}: timeline wajib ${expectedStart}-${expectedEnd}`);
      const wordLimit=Math.floor(expectedDuration*2.2);
      if(countWords(segment.voiceOver)>wordLimit)errors.push(`variant ${variant.variantOrder} segmen ${index+1}: voiceOver melebihi ${wordLimit} kata`);
      if(spec.contract){if(!segment.constructRefs.length)errors.push(`variant ${variant.variantOrder} segmen ${index+1}: constructRefs wajib diisi`);for(const ref of segment.constructRefs)if(!constructIds.has(ref))errors.push(`constructRef tidak dikenal: ${ref}`);}else if(segment.constructRefs.length)errors.push(`variant ${variant.variantOrder} segmen ${index+1}: constructRefs wajib [] tanpa framework`);
      for(const section of PROMPT_SECTIONS)if(!segment.generationPrompt.includes(section))errors.push(`variant ${variant.variantOrder} segmen ${index+1}: generationPrompt kehilangan ${section}`);
    });
  }
  const keys=parsed.data.variants.map((item)=>item.differentiationKey.trim().toLowerCase());
  if(new Set(keys).size!==keys.length)errors.push("differentiationKey antar variant wajib unik");
  return errors;
}

export function validateReplicationClaims(plan:ReplicationPlanBatch,allowedText:string):string[]{
  const haystack=allowedText.toLowerCase(); const errors:string[]=[];
  const checks:Array<[RegExp,string]>=[[/\b(?:rp\.?\s*\d+[.,]?\d*\s*(?:ribu|rb|juta)?|\d+[.,]?\d*\s*(?:%|persen|ribu|juta|x\s+lebih))\b/iu,"angka harga/klaim"],[/\b(?:diskon|promo|gratis|termurah|nomor satu|paling ampuh|pasti sembuh|dijamin|terbukti klinis|ribuan pelanggan)\b/iu,"klaim komersial/testimoni"]];
  for(const variant of plan.variants)for(const segment of variant.segments){const asserted=`${segment.voiceOver}\n${segment.textOverlay}`.toLowerCase();for(const [pattern,label] of checks){const match=asserted.match(pattern)?.[0];if(match&&!haystack.includes(match.toLowerCase()))errors.push(`variant ${variant.variantOrder} segmen ${segment.segmentOrder}: ${label} \"${match}\" tidak ada pada USP/fakta terverifikasi`);}}
  return errors;
}
