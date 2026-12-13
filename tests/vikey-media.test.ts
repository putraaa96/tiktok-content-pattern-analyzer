import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ffmpegFilterPath, sampleTimestamps } from "../src/lib/ai/media-paths.ts";
import { estimateVikeyCost } from "../src/lib/ai/usage.ts";

test("Windows drive path is safe in FFmpeg whisper filter", () => {
  assert.equal(ffmpegFilterPath("C:\\Project\\local-models\\ggml-base.bin", "C:\\Project", path.win32), "local-models/ggml-base.bin");
  assert.throws(() => ffmpegFilterPath("D:\\private\\model.bin", "C:\\Project", path.win32), /folder proyek/);
});

test("quick and deep frame sampling spans the whole video within bounded token budget", () => {
  const quick = sampleTimestamps(60, "quick");
  const deep = sampleTimestamps(60, "deep");
  assert.equal(quick.length, 10);
  assert.equal(deep.length, 24);
  assert.equal(quick[0], 0);
  assert.ok(deep.at(-1)! > 59);
  assert.ok(deep.every((item, index) => index === 0 || item > deep[index - 1]));
});

test("Vikey completion tokens include thinking and must not be billed twice", () => {
  assert.equal(estimateVikeyCost({inputTokens: 1_000_000, outputTokens: 1_000_000, inputUsdPerMillion: 1, outputUsdPerMillion: 2}), 3);
});
