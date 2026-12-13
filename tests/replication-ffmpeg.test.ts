import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ffmpegConcatFileLine } from "../src/lib/replication/ffmpeg-paths.ts";

function run(command:string,args:string[]){const result=spawnSync(command,args,{encoding:"utf8",windowsHide:true});assert.equal(result.status,0,`${command} gagal: ${result.stderr}`);return result.stdout;}

test("smoke FFmpeg menggabungkan dua clip terurut dan hasilnya dapat dibaca FFprobe",(t)=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),"replication-ffmpeg-"));t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const first=path.join(directory,"01-red.mp4");const second=path.join(directory,"02-blue.mp4");const list=path.join(directory,"concat.txt");const output=path.join(directory,"final.mp4");
  for(const [destination,color] of [[first,"red"],[second,"blue"]] as const)run("ffmpeg",["-loglevel","error","-y","-f","lavfi","-i",`color=c=${color}:s=160x284:d=0.4:r=10`,"-c:v","libx264","-pix_fmt","yuv420p",destination]);
  fs.writeFileSync(list,[ffmpegConcatFileLine(first),ffmpegConcatFileLine(second)].join("\n"),"utf8");
  run("ffmpeg",["-loglevel","error","-y","-f","concat","-safe","0","-i",list,"-c:v","libx264","-preset","medium","-crf","20","-c:a","aac","-movflags","+faststart",output]);
  const probe=JSON.parse(run("ffprobe",["-v","error","-show_entries","format=duration","-show_entries","stream=width,height","-select_streams","v:0","-of","json",output])) as {format:{duration:string};streams:Array<{width:number;height:number}>};
  assert.equal(probe.streams[0].width,160);assert.equal(probe.streams[0].height,284);assert.ok(Number(probe.format.duration)>=0.7);
});
