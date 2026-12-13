export function ffmpegConcatFileLine(filePath:string):string{
  const portable=filePath.replaceAll("\\","/").replaceAll("'","'\\''");
  return `file '${portable}'`;
}
