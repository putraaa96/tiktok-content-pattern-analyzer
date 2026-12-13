import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { aggregateAiProjectStatus,isSupportedProbeFormat,isSupportedReplicationUpload,orderedSegmentPaths,replicationVariantDirectory,replicationVariantSegmentsDirectory,validateReplicationClip } from "../src/lib/replication/media-validation.ts";
import { ffmpegConcatFileLine } from "../src/lib/replication/ffmpeg-paths.ts";

const metadata={duration:10.2,width:1080,height:1920,format:"mov,mp4,m4a,3gp,3g2,mj2",sizeBytes:1000,fps:30};

test("hasil Flow memerlukan ekstensi dan MIME video yang didukung",()=>{assert.equal(isSupportedReplicationUpload("hasil.mp4","video/mp4"),true);assert.equal(isSupportedReplicationUpload("hasil.MOV","video/quicktime"),true);assert.equal(isSupportedReplicationUpload("hasil.exe","video/mp4"),false);assert.equal(isSupportedReplicationUpload("hasil.mp4","image/png"),false);assert.equal(isSupportedProbeFormat("matroska,webm"),true);assert.equal(isSupportedProbeFormat("avi"),false);});

test("validasi hasil Flow memeriksa durasi, resolusi, dan format",()=>{assert.deepEqual(validateReplicationClip(metadata,{expectedDuration:10,expectedWidth:1080,expectedHeight:1920}).errors,[]);const invalid=validateReplicationClip({...metadata,duration:12,width:720,height:1280,format:"avi"},{expectedDuration:10,expectedWidth:1080,expectedHeight:1920});assert.equal(invalid.valid,false);assert.equal(invalid.errors.length,3);});

test("urutan concat selalu mengikuti segmentOrder dan menolak celah",()=>{assert.deepEqual(orderedSegmentPaths([{segmentOrder:2,uploadedPath:"b.mp4",validationStatus:"valid"},{segmentOrder:1,uploadedPath:"a.mp4",validationStatus:"valid"}]),["a.mp4","b.mp4"]);assert.throws(()=>orderedSegmentPaths([{segmentOrder:2,uploadedPath:"b.mp4",validationStatus:"valid"}]),/posisi 1/);assert.throws(()=>orderedSegmentPaths([{segmentOrder:1,uploadedPath:null,validationStatus:"pending"}]),/belum valid/);});

test("directory variant memakai separator Windows secara aman",()=>{assert.equal(replicationVariantSegmentsDirectory("C:\\tool\\storage","rep_1",2,path.win32.join),"C:\\tool\\storage\\replication\\rep_1\\variants\\02\\segments");assert.equal(replicationVariantSegmentsDirectory("/tool/storage","rep_1",2,path.posix.join),"/tool/storage/replication/rep_1/variants/02/segments");assert.throws(()=>replicationVariantSegmentsDirectory("C:\\tool","../escape",1,path.win32.join),/ID project/);});

test("path concat FFmpeg menormalisasi separator Windows dan quote",()=>{assert.equal(ffmpegConcatFileLine("C:\\tool\\hasil\\clip 01.mp4"),"file 'C:/tool/hasil/clip 01.mp4'");assert.equal(ffmpegConcatFileLine("C:\\tool\\creator's clip.mp4"),"file 'C:/tool/creator'\\''s clip.mp4'");assert.equal(replicationVariantDirectory("C:\\tool\\storage","rep_1",2,path.win32.join),"C:\\tool\\storage\\replication\\rep_1\\variants\\02");});

test("status project AI mengikuti seluruh status variant",()=>{assert.equal(aggregateAiProjectStatus(["completed","completed"]),"completed");assert.equal(aggregateAiProjectStatus(["ready","completed"]),"ready");assert.equal(aggregateAiProjectStatus(["rendering","ready"]),"rendering");assert.equal(aggregateAiProjectStatus(["failed","completed"]),"failed");assert.equal(aggregateAiProjectStatus(["uploading","planned"]),"uploading");assert.equal(aggregateAiProjectStatus(["planned","planned"]),"ready");});
