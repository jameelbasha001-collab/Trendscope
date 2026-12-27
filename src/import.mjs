// CSV import is deliberately independent of any trend service or API key.
import {opportunity} from './core.mjs';
export const CSV_LIMIT = 1_048_576;
export const TOPIC_LIMIT = 500;
const ROW_LIMIT = 10_000;
const TOPIC_COLUMNS = new Set(['topic','query','trends','search query','search queries','related query','related queries','related topic','related topics']);
const clean = value => String(value ?? '').trim();
const headerKey = value => clean(value).toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');

// Parse comma-delimited, UTF-8 CSV with CRLF/LF, doubled quotes and quoted newlines.
export function parseCsv(text) {
  if(typeof text !== 'string') throw new Error('CSV must be text.');
  if(new TextEncoder().encode(text).length > CSV_LIMIT) throw new Error('CSV exceeds the 1 MB limit.');
  text=text.replace(/^\uFEFF/,'');
  const rows=[]; let row=[], field='', quoted=false, closed=false;
  const pushField=()=>{row.push(field);field='';closed=false;};
  const pushRow=()=>{pushField();if(row.some(v=>v.trim())) rows.push(row);row=[];if(rows.length>ROW_LIMIT)throw new Error('CSV exceeds the row limit.');};
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}
      else field+=c;
    }else if(c===','){pushField();}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;pushRow();}
    else if(c==='"'){if(field.length||closed)throw new Error('Unexpected quote in CSV.');quoted=true;}
    else {if(closed)throw new Error('Unexpected text after quoted CSV field.');field+=c;}
  }
  if(quoted)throw new Error('Unclosed quoted CSV field.');
  if(row.length||field.length||closed)pushRow();
  return rows;
}

export function importTopicCsv(text,{source='User-provided CSV'}={}){
  const rows=parseCsv(text);
  if(!rows.length)throw new Error('CSV contains no header or topics.');
  const headers=rows.shift().map(headerKey);
  const matches=headers.map((h,i)=>TOPIC_COLUMNS.has(h)?i:-1).filter(i=>i>=0);
  if(matches.length!==1)throw new Error('Use exactly one Topic, Query, or Trends column. Time-series files are not supported.');
  const topicIndex=matches[0];
  const sourceIndex=headers.indexOf('source');
  source=clean(source)||'User-provided CSV';
  if(source.length>200)throw new Error('Source label is longer than 200 characters.');
  const results=[],seen=new Set();
  let blank=0,duplicates=0,invalid=0,truncated=0;
  for(const row of rows){
    if(row.length!==headers.length){invalid++;continue;}
    const topic=clean(row[topicIndex]);
    if(!topic){blank++;continue;}
    if(topic.length>200||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(topic)){invalid++;continue;}
    const rowSource=sourceIndex>=0?clean(row[sourceIndex]):'';
    const label=rowSource||source;
    if(label.length>200){invalid++;continue;}
    const key=topic.toLocaleLowerCase('en-IN');
    if(seen.has(key)){duplicates++;continue;}
    seen.add(key);
    if(results.length>=TOPIC_LIMIT){truncated++;continue;}
    const [category,idea]=opportunity(topic);
    results.push({topic,platform:'Imported',category,idea,mode:'imported',traffic:null,publishedAt:null,source:label});
  }
  if(!results.length)throw new Error('No valid topics found in this file.');
  return {items:results,counts:{imported:results.length,blank,duplicates,invalid,truncated}};
}
