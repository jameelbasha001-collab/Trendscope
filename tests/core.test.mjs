import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFeed,filterItems,EXAMPLES,researchLinks,toCsv,safeCsvCell,readWatchlist,itemKey} from '../src/core.mjs';
const feed=(trends,change={})=>({ok:true,geo:'IN',scope:'country',fetchedAt:'2026-12-27T12:00:00Z',trends,...change});
test('valid feed normalizes and deduplicates topics',()=>{
 const r=parseFeed(feed([{topic:' Product &amp; price ',traffic:'100+',publishedAt:'2026-12-27T11:00:00Z'},{topic:'product & price'},{topic:''},{topic:1}]));
 assert.equal(r.items.length,1);assert.equal(r.items[0].topic,'Product & price');assert.equal(r.items[0].traffic,'100+');assert.equal(r.items[0].mode,'live');assert.equal(r.items[0].category,'Affiliate marketing');
});
test('refuses unexpected region, timestamp or data shape',()=>{
 for(const change of [{geo:'US'},{scope:'state'},{fetchedAt:'n/a'},{ok:false},{trends:null}])assert.throws(()=>parseFeed(feed([],change)));
});
test('handles empty and missing optional fields without misleading numbers',()=>{
 assert.equal(parseFeed(feed([])).items.length,0);
 const {items}=parseFeed(feed([{topic:'A topic'}]));assert.equal(items[0].traffic,null);assert.equal(items[0].publishedAt,null);
});
test('example filters use all search terms and source category',()=>{
 assert.deepEqual(filterItems(EXAMPLES,{query:'video editing',platform:'YouTube'}).map(x=>x.topic),['AI video editing tools']);
 assert.equal(filterItems(EXAMPLES,{query:'video editing',platform:'Instagram'}).length,0);
});
test('research links encode special characters and region',()=>{
 const links=researchLinks('tea & coffee #1','IN-TN');const g=new URL(links.google),y=new URL(links.youtube);
 assert.equal(g.searchParams.get('geo'),'IN-TN');assert.equal(g.searchParams.get('q'),'tea & coffee #1');assert.equal(y.searchParams.get('search_query'),'tea & coffee #1');
 assert.equal(new URL(researchLinks('tea','').google).searchParams.has('geo'),false);
});
test('CSV guards formulas and escaping',()=>{
 for(const val of ['=SUM(A1:A3)',' +82','@x','-5','\tfoo'])assert.match(safeCsvCell(val),/^"'/);
 assert.equal(safeCsvCell('a"b'),'"a""b"');
 assert.match(toCsv(EXAMPLES),/Source type/);assert.match(toCsv(EXAMPLES),/example/);
});
test('watchlist tolerates corrupt storage and identifies duplicate topics',()=>{
 assert.deepEqual(readWatchlist({getItem(){return '{broken'}}),[]);
 assert.equal(readWatchlist({getItem(){return JSON.stringify([EXAMPLES[0],{topic:1}])}}).length,1);
 assert.equal(itemKey(EXAMPLES[0]),itemKey({...EXAMPLES[0],topic:EXAMPLES[0].topic.toUpperCase()}));
});
