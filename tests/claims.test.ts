import test from "node:test";
import assert from "node:assert/strict";
import { validateClaims } from "../src/lib/analysis/claims.ts";
import { normalizeAnalysis } from "../src/lib/analysis/schema.ts";

const base = normalizeAnalysis({
  summary:"", transcript:[], tags:[], evidence:[], briefs:[], limitations:[],
  creativeAnatomy:{hook:{text:"",type:"",reason:""},funnel:{primary:"TOFU",secondary:null,reason:"",confidence:"low"},format:"",angle:"",cta:""},
  contentScore:{}, winningPotential:{}, frameworkAnalysis:[], patternsToReplicate:[],
});

test("mendeteksi klaim metrik privat",()=>{assert.ok(validateClaims({...base,summary:"GMV Rp1000000"}).length>0);});
test("mendeteksi dialog lebih dari 22 kata",()=>{const voice="satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas dua belas tiga belas empat belas lima belas enam belas tujuh belas delapan belas sembilan belas dua puluh dua puluh satu dua puluh dua dua puluh tiga";assert.ok(validateClaims({...base,briefs:[{title:"A",pattern:"",hook:"",shots:[],voiceOver:[voice],overlays:[],pacing:"",transition:"",retention:"",cta:""}]}).length>0);});
test("tidak menandai GMV manual yang diberikan sebagai klaim buatan",()=>{
  const result={...base,userWinningContext:{...base.userWinningContext,providedMetrics:{...base.userWinningContext.providedMetrics,gmv:1000000}},summary:"Metrik manual GMV: Rp1000000"};
  assert.equal(validateClaims(result).length,0);
});
