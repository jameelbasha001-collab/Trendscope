// Pure, independently testable dashboard logic.
export const CATEGORIES = ['Content creation', 'Affiliate marketing', 'Blogging & SEO', 'Selling products', 'Digital products', 'Freelancing', 'Online business'];
export const FEED_URL = 'https://trendscope-api.jameelbasha001.workers.dev/api/trends?geo=IN';
export const EXAMPLES = [
  ['AI video editing tools','YouTube','Content creation','Create original tutorials or compare editing workflows.'],
  ['Budget smartphones','Google Search','Affiliate marketing','Research buyer questions and compare verified product specifications.'],
  ['Quick recipe videos','Instagram','Content creation','Test a useful recipe tutorial with a small audience.'],
  ['Printable planners','Pinterest','Digital products','Validate demand for a simple, original planner.'],
  ['Small business website setup','Google Search','Freelancing','Offer a scoped website audit or setup service.'],
  ['Creator economy tips','YouTube','Online business','Interview potential customers before developing a service.'],
].map(([topic,platform,category,idea]) => ({topic,platform,category,idea,mode:'example',traffic:null,publishedAt:null,source:'Illustrative example'}));

export function decodeEntities(value) {
  return String(value).replace(/&(?:amp|apos|quot|lt|gt|#39|#34|#160|#x27);/gi, token => ({'&amp;':'&','&apos;':"'",'&quot;':'"','&lt;':'<','&gt;':'>','&#39;':"'",'&#34;':'"','&#160;':' ','&#x27;':"'"})[token.toLowerCase()] ?? token);
}

export function opportunity(topic) {
  const t = topic.toLowerCase();
  if (/\b(buy|price|best|review|phone|laptop|product|deal|shop)\b/.test(t)) return ['Affiliate marketing','Compare products using verifiable specifications and disclose any affiliate relationship.'];
  if (/\b(job|resume|business|website|design|service|freelance)\b/.test(t)) return ['Freelancing','Research the audience and test a small, clearly scoped service.'];
  if (/\b(recipe|food|fitness|travel|fashion|beauty|game|movie|music)\b/.test(t)) return ['Content creation','Explore original educational or informational content; respect intellectual property.'];
  if (/\b(course|learn|study|exam|language|skill|tutorial)\b/.test(t)) return ['Digital products','Validate interest in an original guide, template or learning resource.'];
  return ['Online business','Investigate why people are searching and whether a useful product or service addresses that need.'];
}

export function parseFeed(data) {
  if (!data || data.ok !== true || data.geo !== 'IN' || data.scope !== 'country' || !Array.isArray(data.trends)) throw new Error('Unexpected feed format');
  const stamp = Date.parse(data.fetchedAt);
  if (!Number.isFinite(stamp)) throw new Error('Missing or invalid feed timestamp');
  const seen = new Set();
  const items = [];
  for (const item of data.trends.slice(0, 250)) {
    if (typeof item?.topic !== 'string') continue;
    const topic = decodeEntities(item.topic).trim().slice(0, 200);
    const key = topic.toLocaleLowerCase('en-IN');
    if (!topic || seen.has(key)) continue;
    seen.add(key);
    const [category, idea] = opportunity(topic);
    const published = Date.parse(item.publishedAt);
    items.push({topic,platform:'Google Search',category,idea,mode:'live',traffic:typeof item.traffic==='string' ? item.traffic.trim().slice(0,40) : null, publishedAt:Number.isFinite(published)?new Date(published).toISOString():null,source:'Google Trends RSS'});
  }
  return {items,fetchedAt:new Date(stamp).toISOString()};
}

export const itemKey = item => item.topic.trim().toLocaleLowerCase('en-IN') + '|' + item.platform + (item.mode==='imported'?'|'+item.source:'');
export function filterItems(items, {query='',category='All',platform='All'}={}) {
  const terms = query.trim().toLocaleLowerCase('en-IN').split(/\s+/).filter(Boolean);
  return items.filter(i => (category==='All'||i.category===category) && (platform==='All'||i.platform===platform) && terms.every(t => [i.topic,i.category,i.platform,i.idea].join(' ').toLocaleLowerCase('en-IN').includes(t)));
}
export function researchLinks(topic, region='IN') {
  const g = new URL('https://trends.google.com/trends/explore');
  if (region) g.searchParams.set('geo',region);
  g.searchParams.set('q',topic);
  const y = new URL('https://www.youtube.com/results');
  y.searchParams.set('search_query',topic);
  return {google:g.toString(),youtube:y.toString()};
}
export function safeCsvCell(value) {
  let t = String(value ?? '');
  if (/^[\t\r\n]|^\s*[=+\-@]/.test(t)) t = "'" + t;
  return '"' + t.replaceAll('"','""') + '"';
}
export function toCsv(items) {
  const headers = ['Topic','Platform','Category','Source type','Source','Approximate traffic','Published UTC','Research idea'];
  return [headers, ...items.map(i=>[i.topic,i.platform,i.category,i.mode,i.source,i.traffic,i.publishedAt,i.idea])].map(row=>row.map(safeCsvCell).join(',')).join('\r\n') + '\r\n';
}
export function readWatchlist(storage) {
  try {
    const parsed = JSON.parse(storage.getItem('trendscope.watchlist.v1') || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(x=>x && typeof x.topic==='string' && typeof x.platform==='string' && CATEGORIES.includes(x.category) && typeof x.idea==='string' && ['live','example','imported'].includes(x.mode) && typeof x.source==='string').slice(0,500);
  } catch { return []; }
}
