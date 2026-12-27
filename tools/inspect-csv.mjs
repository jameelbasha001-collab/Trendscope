// Offline CLI: output JSON for reuse in research and reporting workflows.
import {readFile,stat} from 'node:fs/promises';
import {CSV_LIMIT,importTopicCsv} from '../src/import.mjs';
const [path,flag,label,...rest]=process.argv.slice(2);
if(!path||rest.length||(flag!==undefined&&(flag!=='--source'||!label))){
 console.error('Usage: node tools/inspect-csv.mjs <file.csv> [--source "source label"]');
 process.exitCode=1;
}else{
 try{
  const info=await stat(path);
  if(!info.isFile()||info.size>CSV_LIMIT)throw new Error('Expected a CSV file of at most 1 MB.');
  const result=importTopicCsv(await readFile(path,'utf8'),{source:label});
  console.log(JSON.stringify(result,null,2));
 }catch(error){console.error('CSV import failed: '+error.message);process.exitCode=1;}
}
