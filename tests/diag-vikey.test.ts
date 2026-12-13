import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { execFileSync } from "node:child_process";

test("diagnostik memeriksa semua schema aplikasi tanpa akses Google", () => {
  const output = execFileSync(process.execPath, [
    "--experimental-strip-types", path.resolve(process.cwd(), "scripts/diag-vikey.mjs"),
  ], { cwd: process.cwd(), encoding: "utf8" });
  for (const label of ["framework", "analysis", "planner", "planner-image", "feedback"]) {
    assert.match(output, new RegExp(`\\[${label}\\] siap`));
  }
  assert.match(output, /targeted repair/);
});
