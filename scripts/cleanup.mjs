import fs from "node:fs/promises";
import path from "node:path";

const root=process.cwd();
const envText=await fs.readFile(path.join(root,".env.local"),"utf8").catch(()=>"");
const ttl=Number(envText.match(/^MEDIA_TTL_HOURS=(\d+)/m)?.[1]||24);
const cutoff=Date.now()-ttl*60*60*1000;
let removed=0;
for(const folder of ["uploads","frames","audio"]){const directory=path.join(root,"storage",folder);await fs.mkdir(directory,{recursive:true});for(const entry of await fs.readdir(directory,{withFileTypes:true})){if(!entry.isFile()||entry.name===".gitkeep")continue;const file=path.join(directory,entry.name);if((await fs.stat(file)).mtimeMs<cutoff){await fs.unlink(file);removed+=1;}}}
console.log(`Cleanup selesai: ${removed} file dihapus.`);
