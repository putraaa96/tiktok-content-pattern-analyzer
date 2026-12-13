import test from "node:test";
import assert from "node:assert/strict";
import { findGeminiArrayBoundKeywords } from "../src/lib/ai/gemini-schema.ts";
import { analysisResponseSchema, validateAnalysisOutput, type AnalysisAiOutput } from "../src/lib/analysis/schema.ts";
import { EMPTY_PROVIDED_METRICS } from "../src/lib/analysis/context.ts";
import { normalizeFrameworkContract } from "../src/lib/frameworks/contracts.ts";
import { scoreFeedbackResponseSchema } from "../src/lib/analysis/feedback.ts";

const noWinning = { declaredWinning:false, metricSnapshotId:null, providedMetrics:EMPTY_PROVIDED_METRICS } as const;

function output(): AnalysisAiOutput {
  const score = (
    score: number,
  ): AnalysisAiOutput["contentScore"]["hook"] => ({
    score,
    cause: "Terlihat pada video",
    evidenceIds: ["e1"],
    confidence: "medium",
  });

  return {
    summary: "Ringkasan",

    transcript: [
      {
        start: 0,
        end: 2,
        text: "Halo",
      },
    ],

    productionBlueprint: {
      dominantFormat: "talking_head",

      compositing: {
        mode: "unknown",
        confidence: "low",
        evidenceIds: [],
        visualCues: [],
      },

      visualHook:
        "Talent menyapa langsung ke kamera",

      backgroundRole:
        "Background mendukung konteks pembuka",

      subjectLayout:
        "Talent berada di tengah frame",

      cameraGrammar:
        "Medium close-up dengan kamera statis",

      lighting:
        "Cahaya lembut dari depan",

      editingGrammar:
        "Potongan langsung tanpa transisi kompleks",

      continuityInvariants: [
        "Posisi talent tetap konsisten",
        "Framing medium close-up dipertahankan",
      ],
    },

    timeline: [
      {
        startSecond: 0,
        endSecond: 2,
        visual: "Talent menyapa ke kamera",
        shotStructure: "close-up",
        voiceOver: "Halo",
        textOverlay: "",
        productPresence: "Tidak terlihat",
        transition: "cut",
        pacing: "cepat",
        narrativeFunction: "hook",
        evidenceStatus: "observed",
        evidenceIds: ["e1"],
      },
    ],

    creativeAnatomy: {
      hook: {
        text: "Halo",
        type: "verbal",
        reason: "Membuka topik",
      },

      funnel: {
        primary: "TOFU",
        secondary: null,
        reason: "Edukasi",
        confidence: "medium",
      },

      format: "talking head",
      angle: "problem",
      cta: "Coba evaluasi",
    },

    winningPotential: {
      verdict: "moderate",
      summary: "Ada potensi kreatif",
      positiveSignals: [
        "Hook jelas",
      ],

      supportingFactors: [
        {
          title: "Hook",
          whyItMayContribute:
            "Membantu perhatian",
          evidenceIds: ["e1"],
          confidence: "medium",
          transferablePattern:
            "Mulai langsung",
          doNotCopy:
            "Identitas kreator",
          frameworkRefs: [],
        },
        {
          title: "Kejelasan",
          whyItMayContribute:
            "Memudahkan pemahaman",
          evidenceIds: ["e1"],
          confidence: "medium",
          transferablePattern:
            "Pesan ringkas",
          doNotCopy:
            "Kalimat kreator",
          frameworkRefs: [],
        },
      ],

      caveat:
        "Bukan bukti performa",
    },

    tags: [
      "edukasi",
    ],

    evidence: [
      {
        id: "e1",
        timestampStart: 0,
        timestampEnd: 2,
        source: "speech",
        status: "observed",
        quote: "Halo",
        supports: "Hook",
      },
    ],

    contentScore: {
      hook: score(10),
      clarity: score(10),
      angle: score(10),
      formatFit: score(10),
      storytelling: score(5),
      ctaFit: score(5),
    },

    frameworkAnalysis: [],

    patternsToReplicate: [
      {
        pattern: "Hook langsung",
        why: "Ringkas",
        evidenceIds: ["e1"],
      },
      {
        pattern: "CTA relevan",
        why: "Sesuai konteks",
        evidenceIds: ["e1"],
      },
    ],

    briefs: [
      0,
      1,
      2,
    ].map((index) => ({
      title: `Konsep ${index + 1}`,
      pattern: "hook",
      hook: "Halo",
      shots: ["Buka"],
      voiceOver: ["Halo"],
      overlays: ["Halo"],
      pacing: "cepat",
      transition: "cut",
      retention: "pertanyaan",
      cta: "Coba",
    })),

    limitations: [
      "Tanpa metrik",
    ],
  };
}

test("schema Gemini Analysis v3 bebas minItems dan maxItems",()=>{
  assert.deepEqual(findGeminiArrayBoundKeywords(analysisResponseSchema),[]);
  assert.deepEqual(findGeminiArrayBoundKeywords(scoreFeedbackResponseSchema),[]);
});

test("tanpa framework wajib menghasilkan frameworkAnalysis dan refs kosong",()=>{
  assert.deepEqual(validateAnalysisOutput(output(),{frameworkContract:null,userWinningContext:noWinning}),[]);
  const bad=output(); bad.winningPotential.supportingFactors[0].frameworkRefs=["aida_attention"];
  assert.ok(validateAnalysisOutput(bad,{frameworkContract:null,userWinningContext:noWinning}).some((item)=>item.includes("frameworkRefs")));
});

test("frameworkAnalysis wajib persis mengikuti construct contract",()=>{
  const contract=normalizeFrameworkContract({
    identity:{name:"AIDA",versionLabel:"1",type:"sequential",purpose:"Menganalisis alur",suitableFor:[],unsuitableFor:[]},
    constructs:[{id:"attention",name:"Attention",aliases:[],definition:"Menarik perhatian",role:"Membuka perhatian",sequenceOrder:1,analysisQuestions:["Apa pembuka?"],observableEvidence:["Teks pembuka"],requiredInputs:["video"],outputFields:["temuan"],sourcePages:[1]}],
    relationships:[],evidenceRules:[],videoAnalysisContract:{requiredVideoInputs:["video"],requiredExternalInputs:[],timelineFields:["timestamp"],overallOutputSections:["analysis"]},limitations:[],ambiguities:[],sourceSummary:{pagesUsed:[1],pagesIgnored:[],notes:""},
  },{frameworkName:"AIDA",pageCount:1});
  const value=output();
  value.frameworkAnalysis=[{constructId:"attention",constructName:"Attention",findings:"Hook terlihat",evidenceIds:["e1"],missingData:[],evidenceStatus:"observed",recommendation:"Pertahankan"}];
  value.winningPotential.supportingFactors.forEach((factor)=>{factor.frameworkRefs=["attention"];});
  assert.deepEqual(validateAnalysisOutput(value,{frameworkContract:contract,userWinningContext:noWinning}),[]);
  value.frameworkAnalysis=[];
  assert.ok(validateAnalysisOutput(value,{frameworkContract:contract,userWinningContext:noWinning}).some((item)=>item.includes("tepat 1 entri")));
});

test("timeline wajib berurutan dan merujuk evidenceId yang valid",()=>{
  assert.deepEqual(validateAnalysisOutput(output(),{frameworkContract:null,userWinningContext:noWinning}),[]);
  const overlapping=output();
  overlapping.timeline=[
    {startSecond:0,endSecond:3,visual:"a",shotStructure:"medium",voiceOver:"",textOverlay:"",productPresence:"Tidak terlihat",transition:"cut",pacing:"cepat",narrativeFunction:"hook",evidenceStatus:"observed",evidenceIds:["e1"]},
    {startSecond:1,endSecond:4,visual:"b",shotStructure:"medium",voiceOver:"",textOverlay:"",productPresence:"Tidak terlihat",transition:"cut",pacing:"cepat",narrativeFunction:"solusi",evidenceStatus:"observed",evidenceIds:["e1"]},
  ];
  assert.ok(validateAnalysisOutput(overlapping,{frameworkContract:null,userWinningContext:noWinning}).some((item)=>item.includes("tumpang tindih")));
  const badRef=output();
  badRef.timeline[0].evidenceIds=["e_tidak_ada"];
  assert.ok(validateAnalysisOutput(badRef,{frameworkContract:null,userWinningContext:noWinning}).some((item)=>item.includes("timeline[0]")));
  const empty=output();
  empty.timeline=[];
  assert.ok(validateAnalysisOutput(empty,{frameworkContract:null,userWinningContext:noWinning}).some((item)=>item.includes("sedikitnya satu shot")));
});

test("winning tanpa metrik tidak boleh menyebut angka pada winningPotential",()=>{
  const value=output(); value.winningPotential.summary="Video punya 10 ribu views";
  const context={...noWinning,declaredWinning:true};
  assert.ok(validateAnalysisOutput(value,{frameworkContract:null,userWinningContext:context}).some((item)=>item.includes("tidak boleh menyebut angka")));
});
