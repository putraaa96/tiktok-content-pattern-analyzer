export function portableFileName(filePath:string):string{return filePath.split(/[\\/]/).filter(Boolean).pop()||"file";}

export function detectProductImageMime(buffer:Uint8Array):string|null{
  if(buffer.length>=8&&Buffer.from(buffer.subarray(0,8)).equals(Buffer.from([137,80,78,71,13,10,26,10])))return "image/png";
  if(buffer.length>=3&&buffer[0]===0xff&&buffer[1]===0xd8&&buffer[2]===0xff)return "image/jpeg";
  if(buffer.length>=12&&Buffer.from(buffer.subarray(0,4)).toString("ascii")==="RIFF"&&Buffer.from(buffer.subarray(8,12)).toString("ascii")==="WEBP")return "image/webp";
  return null;
}
