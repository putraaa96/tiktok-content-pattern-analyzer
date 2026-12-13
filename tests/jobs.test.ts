import test from "node:test";import assert from "node:assert/strict";import { canTransition } from "../src/lib/jobs.ts";
test("transisi quick analysis valid",()=>{assert.equal(canTransition("QUEUED","QUICK_ANALYZING"),true);assert.equal(canTransition("QUICK_ANALYZING","QUICK_COMPLETED"),true);});
test("job selesai tidak boleh kembali berjalan",()=>{assert.equal(canTransition("COMPLETED","QUEUED"),false);});
