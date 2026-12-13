import test from "node:test";import assert from "node:assert/strict";import { canonicalizeTikTokUrl } from "../src/lib/utils.ts";
test("canonicalize URL menghapus query dan hash",()=>{assert.equal(canonicalizeTikTokUrl("https://www.tiktok.com/@abc/video/123?is_from_webapp=1#x"),"https://www.tiktok.com/@abc/video/123");});
test("menolak domain non TikTok",()=>{assert.throws(()=>canonicalizeTikTokUrl("https://example.com/video/1"));});
