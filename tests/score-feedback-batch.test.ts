import test from "node:test";
import assert from "node:assert/strict";
import { findGeminiArrayBoundKeywords } from "../src/lib/ai/gemini-schema.ts";
import { normalizeFrameworkContract } from "../src/lib/frameworks/contracts.ts";
import { scoreFeedbackBatchSchema, scoreFeedbackBatchResponseSchema, validateScoreFeedbackBatch, buildScoreFeedbackBatchPrompt } from "../src/lib/analysis/feedback.ts";

const KEYS = ["hook","clarity","angle","formatFit","storytelling","ctaFit"] as const;
const entry = () => ({ improvement: { text: "Perjelas janji pada pembuka.", frameworkRefs: [] as string[] }, example: "Mulai dengan masalah utama." });
const batch = () => Object.fromEntries(KEYS.map((key) => [key, entry()]));

test("schema batch feedback bebas minItems dan maxItems",()=>{
  assert.deepEqual(findGeminiArrayBoundKeywords(scoreFeedbackBatchResponseSchema),[]);
});

test("batch feedback tanpa framework tidak boleh membawa frameworkRefs",()=>{
  const output=scoreFeedbackBatchSchema.parse(batch());
  assert.deepEqual(validateScoreFeedbackBatch(output,null),[]);
  output.hook.improvement.frameworkRefs=["attention"];
  assert.ok(validateScoreFeedbackBatch(output,null).some((item)=>item.startsWith("hook:")&&item.includes("frameworkRefs")));
});

test("batch feedback menolak dimensi yang hilang",()=>{
  const incomplete=batch();
  delete (incomplete as Record<string,unknown>).ctaFit;
  assert.ok(validateScoreFeedbackBatch(incomplete,null).length>0);
});

test("batch feedback dengan framework hanya menerima constructId yang sah",()=>{
  const contract=normalizeFrameworkContract({
    identity:{name:"AIDA",versionLabel:"1",type:"sequential",purpose:"Menganalisis alur",suitableFor:[],unsuitableFor:[]},
    constructs:[{id:"attention",name:"Attention",aliases:[],definition:"Menarik perhatian",role:"Membuka perhatian",sequenceOrder:1,analysisQuestions:["Apa pembuka?"],observableEvidence:["Teks pembuka"],requiredInputs:["video"],outputFields:["temuan"],sourcePages:[1]}],
    relationships:[],evidenceRules:[],videoAnalysisContract:{requiredVideoInputs:["video"],requiredExternalInputs:[],timelineFields:["timestamp"],overallOutputSections:["analysis"]},limitations:[],ambiguities:[],sourceSummary:{pagesUsed:[1],pagesIgnored:[],notes:""},
  },{frameworkName:"AIDA",pageCount:1});
  const output=scoreFeedbackBatchSchema.parse(batch());
  for (const key of KEYS) output[key].improvement.frameworkRefs=["attention"];
  assert.deepEqual(validateScoreFeedbackBatch(output,contract),[]);
  output.hook.improvement.frameworkRefs=["interest"];
  assert.ok(validateScoreFeedbackBatch(output,contract).some((item)=>item.startsWith("hook:")&&item.includes("frameworkRefs tidak dikenal")));
});

test("prompt batch memuat seluruh dimensi skor",()=>{
  const result={contentScore:Object.fromEntries(KEYS.map((key)=>[key,{score:1,max:25,cause:`sebab ${key}`,evidenceIds:[]}])),evidence:[]};
  const prompt=buildScoreFeedbackBatchPrompt({result:result as unknown as Parameters<typeof buildScoreFeedbackBatchPrompt>[0]["result"],contract:null});
  for (const key of KEYS) assert.ok(prompt.includes(key));
});
