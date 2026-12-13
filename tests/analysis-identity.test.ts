import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  makeAnalysisCacheKey,
  makeAnalysisIdempotencyKey,
  resolveJobFramework,
} from "../src/lib/analysis/identity.ts";
import { analysisContextSha256, EMPTY_PROVIDED_METRICS } from "../src/lib/analysis/context.ts";

test("runner tidak fallback ke framework aktif saat job memilih tanpa framework", () => {
  let lookupCount = 0;
  const resolved = resolveJobFramework(null, () => {
    lookupCount += 1;
    return { id: "fwv_active" };
  });

  assert.equal(resolved, null);
  assert.equal(lookupCount, 0);

  const runnerSource = fs.readFileSync(new URL("../src/lib/analysis/runner.ts", import.meta.url), "utf8");
  assert.doesNotMatch(runnerSource, /frameworkRepo\.getActiveVersion\s*\(/);
});

test("framework yang dipilih harus ditemukan dan tidak boleh diganti diam-diam", () => {
  assert.throws(
    () => resolveJobFramework("fwv_missing", () => undefined),
    /Framework version job tidak ditemukan: fwv_missing/,
  );
  assert.deepEqual(
    resolveJobFramework("fwv_selected", (id) => ({ id })),
    { id: "fwv_selected" },
  );
});

test("idempotency key memuat framework version atau literal no-framework", () => {
  const withoutFramework = makeAnalysisIdempotencyKey({
    videoId: "vid_1", frameworkVersionId: null, mode: "quick", model: "gemini-test",
  });
  const withFramework = makeAnalysisIdempotencyKey({
    videoId: "vid_1", frameworkVersionId: "fwv_7", mode: "quick", model: "gemini-test",
  });

  assert.match(withoutFramework, /:no-framework:/);
  assert.match(withFramework, /:fwv_7:/);
  assert.notEqual(withoutFramework, withFramework);
});

test("cache key memisahkan no-framework dan setiap framework version", () => {
  const common = { videoHash: "hash-video", mode: "quick" as const, model: "gemini-test" };
  const withoutFramework = makeAnalysisCacheKey({ ...common, frameworkVersionId: null });
  const frameworkA = makeAnalysisCacheKey({ ...common, frameworkVersionId: "fwv_a" });
  const frameworkB = makeAnalysisCacheKey({ ...common, frameworkVersionId: "fwv_b" });

  assert.match(withoutFramework, /:no-framework:/);
  assert.match(frameworkA, /:fwv_a:/);
  assert.equal(new Set([withoutFramework, frameworkA, frameworkB]).size, 3);
});

test("idempotency dan cache memisahkan winning context yang berbeda", () => {
  const common = { videoId: "vid_1", frameworkVersionId: null, mode: "quick" as const, model: "gemini-test" };
  assert.notEqual(
    makeAnalysisIdempotencyKey({ ...common, analysisContextHash: "ctx-a" }),
    makeAnalysisIdempotencyKey({ ...common, analysisContextHash: "ctx-b" }),
  );
  const cacheCommon = { videoHash: "hash", frameworkVersionId: null, mode: "quick" as const, model: "gemini-test" };
  assert.notEqual(
    makeAnalysisCacheKey({ ...cacheCommon, analysisContextHash: "ctx-a" }),
    makeAnalysisCacheKey({ ...cacheCommon, analysisContextHash: "ctx-b" }),
  );
});

test("hash konteks mengabaikan id snapshot tetapi membedakan nilai metrik", () => {
  const base = { declaredWinning: true, metricSnapshotId: "met_a", providedMetrics: EMPTY_PROVIDED_METRICS };
  assert.equal(analysisContextSha256(base), analysisContextSha256({ ...base, metricSnapshotId: "met_b" }));
  assert.notEqual(
    analysisContextSha256(base),
    analysisContextSha256({ ...base, providedMetrics: { ...base.providedMetrics, views: 100 } }),
  );
});
