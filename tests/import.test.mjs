import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {parseCsv,importTopicCsv,CSV_LIMIT,TOPIC_LIMIT} from '../src/import.mjs';
import {itemKey,readWatchlist,toCsv} from '../src/core.mjs';

test('CSV handles BOM, CRLF, escaped quotes, embedded commas and newlines',()=>{
 assert.deepEqual(parseCsv('\uFEFFTopic,Source\r\n"tea, coffee","source ""A"""\r\n"one\ntwo",B\n'),[['Topic','Source'],['tea, coffee','source "A"'],['one\ntwo','B']]);
});
test('CSV rejects malformed quote syntax and excessive input',()=>{
 for(const input of ['Topic\n"a', 'Topic\na"b', 'Topic\n"a"x'])assert.throws(()=>parseCsv(input));
 assert.throws(()=>parseCsv('x'.repeat(CSV_LIMIT+1)),/1 MB/);
});
test('normalizes topics, deduplicates and preserves source without inventing metrics',()=>{
 const r=importTopicCsv('Trends,Source,Search volume\nWater bottle,Example only,1000+\nwater bottle,Other,50\n"Tea, coffee",,42\n',{source:'User dataset'});
 assert.equal(r.counts.duplicates,1);assert.equal(r.items.length,2);
 assert.equal(r.items[0].source,'Example only');assert.equal(r.items[1].source,'User dataset');
 assert.equal(r.items[0].mode,'imported');assert.equal(r.items[0].traffic,null);assert.equal(r.items[0].publishedAt,null);
});
test('rejects unsupported and ambiguous data formats',()=>{
 for(const text of ['Day,Interest\n2026-12-01,100','Topic,Query\nx,y','Topic','Topic\n'+'a'.repeat(201)])assert.throws(()=>importTopicCsv(text));
});
test('bounds item counts and rejects wrong-width rows',()=>{
 const r=importTopicCsv('Topic,Source\nwrong,width,extra\n'+Array.from({length:TOPIC_LIMIT+2},(_,i)=>'Topic '+i+',Source A').join('\n'));
 assert.equal(r.counts.imported,TOPIC_LIMIT);assert.equal(r.counts.invalid,1);assert.equal(r.counts.truncated,2);
});
test('watchlist and exports preserve imported source labels',()=>{
 const [item]=importTopicCsv('Topic,Source\nTopic A,Local dataset').items;
 assert.equal(readWatchlist({getItem:()=>JSON.stringify([item])})[0].mode,'imported');
 assert.notEqual(itemKey(item),itemKey({...item,source:'Another dataset'}));
 assert.match(toCsv([item]),/Local dataset/);
});
test('CLI outputs JSON and counts duplicates using the same importer',()=>{
 const r=spawnSync(process.execPath,['tools/inspect-csv.mjs','examples/topics.csv'],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);const result=JSON.parse(r.stdout);assert.equal(result.counts.imported,3);assert.equal(result.counts.duplicates,1);
});
