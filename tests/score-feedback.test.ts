import test from "node:test";
import assert from "node:assert/strict";
import { findGeminiArrayBoundKeywords } from "../src/lib/ai/gemini-schema.ts";
import { normalizeFrameworkContract } from "../src/lib/frameworks/contracts.ts";
import { scoreFeedbackSchema, scoreFeedbackResponseSchema, validateScoreFeedback } from "../src/lib/analysis/feedback.ts";

test("schema feedback skor Gemini bebas minItems dan maxItems",()=>{
  assert.deepEqual(findGeminiArrayBoundKeywords(scoreFeedbackResponseSchema),[]);
});

test("feedback tanpa framework tidak boleh membawa frameworkRefs",()=>{
  const output=scoreFeedbackSchema.parse({improvement:{text:"Perjelas janji pada pembuka.",frameworkRefs:[]},example:"Mulai dengan masalah utama."});
  assert.deepEqual(validateScoreFeedback(output,null),[]);
  output.improvement.frameworkRefs=["attention"];
  assert.ok(validateScoreFeedback(output,null).some((item)=>item.includes("frameworkRefs")));
});

test("feedback dengan framework hanya menerima constructId yang sah",()=>{
  const contract=normalizeFrameworkContract({
    identity:{name:"AIDA",versionLabel:"1",type:"sequential",purpose:"Menganalisis alur",suitableFor:[],unsuitableFor:[]},
    constructs:[{id:"attention",name:"Attention",aliases:[],definition:"Menarik perhatian",role:"Membuka perhatian",sequenceOrder:1,analysisQuestions:["Apa pembuka?"],observableEvidence:["Teks pembuka"],requiredInputs:["video"],outputFields:["temuan"],sourcePages:[1]}],
    relationships:[],evidenceRules:[],videoAnalysisContract:{requiredVideoInputs:["video"],requiredExternalInputs:[],timelineFields:["timestamp"],overallOutputSections:["analysis"]},limitations:[],ambiguities:[],sourceSummary:{pagesUsed:[1],pagesIgnored:[],notes:""},
  },{frameworkName:"AIDA",pageCount:1});
  const output=scoreFeedbackSchema.parse({improvement:{text:"Perkuat Attention.",frameworkRefs:["attention"]},example:"Buka dengan konflik utama."});
  assert.deepEqual(validateScoreFeedback(output,contract),[]);
  output.improvement.frameworkRefs=["interest"];
  assert.ok(validateScoreFeedback(output,contract).some((item)=>item.includes("frameworkRefs tidak dikenal")));
});

test("feedback menolak klaim performa dan produk yang tidak aman",()=>{
  const output=scoreFeedbackSchema.parse({improvement:{text:"Jamin produk pasti menyembuhkan dan viral.",frameworkRefs:[]},example:"Diskon 90% hari ini."});
  assert.ok(validateScoreFeedback(output,null).length>0);
});
