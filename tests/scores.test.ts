import test from "node:test";import assert from "node:assert/strict";import { deriveRates,publicPerformanceScore } from "../src/lib/analysis/scores.ts";
test("menghitung public rates",()=>{const rates=deriveRates({views:1000,likes:100,comments:20,shares:10,followers:500});assert.equal(rates.likeRate,10);assert.equal(rates.engagementRate,13);assert.equal(rates.viewToFollower,2);});
test("performance score deterministik dan provisional",()=>{const result=publicPerformanceScore({view:100,like:80,comment:60,share:40},4);assert.equal(result.score,74);assert.match(result.label,/Provisional/);});
