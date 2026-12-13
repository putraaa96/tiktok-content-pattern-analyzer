import test from "node:test";
import assert from "node:assert/strict";
import { hasProvidedMetrics, parseUserWinningContext } from "../src/lib/analysis/context.ts";

test("toggle winning boleh aktif tanpa angka metrik",()=>{
  const context=parseUserWinningContext({declaredWinning:"on",views:"",orders:"",gmv:""});
  assert.equal(context.declaredWinning,true);
  assert.equal(hasProvidedMetrics(context.providedMetrics),false);
  assert.deepEqual(context.providedMetrics,{views:null,likes:null,comments:null,shares:null,orders:null,gmv:null});
});

test("orders dan gmv dinormalisasi tanpa mengubah kosong menjadi nol",()=>{
  const context=parseUserWinningContext({declaredWinning:true,orders:"12",gmv:"125000.50"});
  assert.equal(context.providedMetrics.orders,12);
  assert.equal(context.providedMetrics.gmv,125000.5);
  assert.equal(context.providedMetrics.views,null);
});

test("metrik negatif ditolak",()=>{
  assert.throws(()=>parseUserWinningContext({orders:"-1"}),/Orders harus berupa angka nol atau lebih/);
});
