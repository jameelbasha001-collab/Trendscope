import {CATEGORIES,FEED_URL,EXAMPLES,parseFeed,filterItems,itemKey,readWatchlist,researchLinks,toCsv} from './core.mjs';
import {CSV_LIMIT,importTopicCsv} from './import.mjs';
const $ = id => document.getElementById(id);
const storage = (()=>{try{return window.localStorage}catch{return null}})();
let saved = storage ? readWatchlist(storage) : [];
let imported=[];
let view='live',state='loading',feed=null,lastError='',requestId=0,storageWarning=!storage;
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
for(const category of CATEGORIES){const o=make('option','',category);o.value=category;$('category').append(o);}
function saveItem(item){
  const key=itemKey(item);
  saved=saved.some(i=>itemKey(i)===key)?saved.filter(i=>itemKey(i)!==key):[...saved,item];
  try { if(storage) storage.setItem('trendscope.watchlist.v1',JSON.stringify(saved)); }
  catch { storageWarning=true; }
  render();
  const next=[...$('cards').querySelectorAll('button.save')].find(b=>b.dataset.topicKey===key);
  if(next) next.focus(); else $('saved').focus();
}
function buildCard(item){
  const card=make('article','card');
  const top=make('div','card-top');
  const tag=make('span','tag'+(item.mode==='example'?' example':''),item.mode==='example'?'Example · '+item.platform:item.mode==='imported'?'Imported CSV':'India · '+item.platform);
  const isSaved=saved.some(i=>itemKey(i)===itemKey(item));
  const button=make('button','save',isSaved?'Saved ✓':'Save topic');
  button.type='button';button.dataset.topicKey=itemKey(item);button.setAttribute('aria-pressed',String(isSaved));
  button.setAttribute('aria-label',(isSaved?'Remove saved topic: ':'Save topic: ')+item.topic);
  button.addEventListener('click',()=>saveItem(item));
  top.append(tag,button);
  const heading=make('h3','',item.topic);
  const cat=make('div','category',item.category);
  const meta=make('p','meta',item.mode==='example'?'Illustrative idea · not a measured trend':item.mode==='imported'?'Source: '+item.source+' · No measured traffic inferred':'Approx. traffic: '+(item.traffic||'Not supplied')+' · '+(item.publishedAt?new Date(item.publishedAt).toLocaleString():'Publication time unavailable'));
  const idea=make('div','idea');idea.append(make('strong','','Research suggestion'),make('span','',item.idea));
  const links=make('div','links');
  const urls=researchLinks(item.topic,$('region').value);
  for(const [label,url] of [['Google Trends ↗',urls.google],['YouTube search ↗',urls.youtube]]){const a=make('a','',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}
  card.append(top,heading,cat,meta,idea,links);
  return card;
}
function render(){
  for(const v of ['live','examples','imported','saved']) $(v).setAttribute('aria-pressed',String(v===view));
  $('saved-count').textContent=String(saved.length);
  const badge=$('mode-label'),status=$('status');
  status.dataset.error=String(view==='live'&&state==='error');
  $('refresh').hidden=view!=='live';
  $('import-panel').hidden=view!=='imported';
  $('refresh').disabled=state==='loading';
  $('export').disabled=saved.length===0;
  let items=[];
  if(view==='live'){
    $('section-title').textContent='India trend feed';
    badge.dataset.mode=state;
    if(state==='loading'){badge.textContent='CONNECTING';status.textContent='Loading the India-wide feed…';}
    if(state==='ready'){
      items=feed.items;badge.textContent='LIVE FEED · INDIA';
      const age=Math.max(0,Date.now()-Date.parse(feed.fetchedAt));
      status.textContent='Feed fetched '+new Date(feed.fetchedAt).toLocaleString()+'. '+(age>60*60*1000?'This snapshot is more than an hour old. ':'')+'Traffic is approximate; the feed is not a complete ranking.';
    }
    if(state==='error'){badge.textContent='FEED UNAVAILABLE';status.textContent='The live feed could not be loaded. '+lastError+' Try refreshing or choose Example ideas.';}
  }else if(view==='examples'){
    items=EXAMPLES;badge.dataset.mode='example';badge.textContent='ILLUSTRATIVE EXAMPLES';$('section-title').textContent='Research examples';
    status.textContent='These are example ideas only. They are not current rankings, measured demand or earning projections.';
  }else if(view==='imported'){
    items=imported;badge.dataset.mode='imported';badge.textContent='USER-PROVIDED DATA';$('section-title').textContent='Imported topics';
    status.textContent='Imported topics stay in this tab until saved. The source label is user-provided; these are not verified live rankings.';
  }else{
    items=saved;badge.dataset.mode='saved';badge.textContent='LOCAL WATCHLIST';$('section-title').textContent='Your saved topics';
    status.textContent='Saved topics keep their source labels. They are stored in this browser, not synchronized to other devices.';
  }
  if(storageWarning) status.textContent += ' Local browser storage is unavailable. Export before closing.';
  const list=filterItems(items,{query:$('search').value,category:$('category').value,platform:$('platform').value});
  $('count').textContent=list.length+' of '+items.length+' topics';
  $('cards').replaceChildren(...list.map(buildCard));
  if(!list.length){
    const message=view==='live'&&state==='loading'?'Loading…':view==='live'&&state==='error'?'No live data available.':view==='imported'&&!items.length?'Choose a CSV file to import topics.':view==='saved'&&!items.length?'Save topics from the other views to build your watchlist.':'No matching topics. Try changing the filters.';
    $('cards').append(make('p','empty',message));
  }
}
async function load(){
  const id=++requestId;
  state='loading';lastError='';render();
  try{
    const r=await fetch(FEED_URL,{signal:AbortSignal.timeout(10000),cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);
    const result=parseFeed(await r.json());
    if(id!==requestId)return;
    feed=result;state='ready';
  }catch(e){
    if(id!==requestId)return;
    state='error';lastError=e?.name==='TimeoutError'?'The request timed out.':'The endpoint or response is unavailable.';
  }
  render();
}
for(const id of ['search','category','platform','region'])$(id).addEventListener('input',render);
for(const v of ['live','examples','imported','saved'])$(v).addEventListener('click',()=>{
  view=v;$('search').value='';$('category').value='All';$('platform').value='All';render();
});
$('import-run').addEventListener('click',async()=>{
  const f=$('import-file').files?.[0], result=$('import-result');
  if(!f){result.textContent='Choose a CSV file first.';return;}
  if(f.size>CSV_LIMIT){result.textContent='File exceeds the 1 MB limit.';return;}
  try{
    const parsed=importTopicCsv(await f.text(),{source:$('import-source').value});
    imported=parsed.items;const c=parsed.counts;
    result.textContent='Imported '+c.imported+' topics. '+c.duplicates+' duplicate, '+c.blank+' blank, '+c.invalid+' invalid, '+c.truncated+' over the topic limit.';
    $('search').value='';$('category').value='All';$('platform').value='All';render();
  }catch(error){result.textContent=error.message;}
});
$('refresh').addEventListener('click',load);
$('export').addEventListener('click',()=>{
  const blob=new Blob(['\uFEFF',toCsv(saved)],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=make('a');a.href=url;a.download='trendscope-watchlist.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
render();load();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{});}
