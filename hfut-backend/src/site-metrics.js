import {checkIpRateLimit} from './contribution-rate-limit.js';
const allowedOrigins=new Set(['https://qbank.junpgle.me','https://qbank.junpgle.dev','https://cxcy.junpgle.me']);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const chinaDay=(now=Date.now())=>new Date(now+8*3600000).toISOString().slice(0,10);
export function isLocalMetricsOrigin(origin){
  try{const url=new URL(origin);return ['http:','https:'].includes(url.protocol)&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.origin===origin;}catch{return false;}
}
// A D1-backed snapshot avoids per-isolate WeakMap cache misses. Refreshing every
// five minutes is sufficient for the online indicator and avoids repeated scans.
const ONLINE_TTL=300000;
const onlineSelect='SELECT online_count,online_refreshed_at FROM SiteMetricTotals WHERE id=1';
const firstRow=r=>r?.results?.[0];
function requireTotals(row){
  if(!row)throw Error('SiteMetricTotals missing; apply migration 0012');
  return row;
}
async function resolveOnlineCount(db,row,now){
  requireTotals(row);
  if(Number(row.online_refreshed_at)>now-ONLINE_TTL)return Number(row.online_count);
  const threshold=new Date(now-180000).toISOString();
  const [,snapshot]=await db.batch([
    db.prepare('UPDATE SiteMetricTotals SET online_count=(SELECT COUNT(*) FROM UserPresence WHERE last_seen>?),online_refreshed_at=? WHERE id=1 AND online_refreshed_at<=?').bind(threshold,now,now-ONLINE_TTL),
    db.prepare(onlineSelect)
  ]);
  return Number(requireTotals(firstRow(snapshot)).online_count);
}
export async function readOnlineCount(db,now=Date.now()){
  const [snapshot]=await db.batch([db.prepare(onlineSelect)]);
  return resolveOnlineCount(db,firstRow(snapshot),now);
}
async function collectMetrics(db,now,visitId=null,visitorId=null){
  const day=chinaDay(now),statements=[];
  if(visitId)statements.push(db.prepare('INSERT INTO SitePageViews(visit_id,day) VALUES(?,?) ON CONFLICT(visit_id) DO NOTHING').bind(visitId,day));
  if(visitorId)statements.push(db.prepare('INSERT INTO SiteDailyVisitors(day,visitor_id) VALUES(?,?) ON CONFLICT(day,visitor_id) DO NOTHING').bind(day,visitorId));
  const offset=statements.length;
  statements.push(db.prepare("SELECT t.registered_count,t.measured_page_views,t.online_count,t.online_refreshed_at,COALESCE(d.page_views,0) AS today_views,COALESCE(d.unique_visitors,0) AS today_visitors,(SELECT value FROM SystemConfig WHERE key='historical_page_views_estimate') AS historical_estimate FROM SiteMetricTotals t LEFT JOIN SiteDailyMetrics d ON d.day=? WHERE t.id=1").bind(day));
  const result=await db.batch(statements);
  const row=requireTotals(firstRow(result[offset]));
  const rawEstimate=Number(row.historical_estimate??0);
  const historicalPageViewsEstimate=Number.isSafeInteger(rawEstimate)&&rawEstimate>=0?rawEstimate:0;
  const measuredPageViews=Number(row.measured_page_views);
  // Keep inferred history separate from measured page-view receipts.
  return {day,pageViews:Number(row.today_views),todayVisitors:Number(row.today_visitors),totalPageViews:measuredPageViews+historicalPageViewsEstimate,measuredPageViews,historicalPageViewsEstimate,registeredCount:Number(row.registered_count),onlineCount:await resolveOnlineCount(db,row,now)};
}
export function recordSiteVisit(db,id,now=Date.now(),visitorId=id){
  if(typeof id!=='string'||!uuid.test(id)||typeof visitorId!=='string'||!uuid.test(visitorId))return Promise.reject(Error('invalid visit or visitor id'));
  return collectMetrics(db,now,id,visitorId);
}
export function readSiteMetrics(db,now=Date.now()){return collectMetrics(db,now);}
// Existing verification/deletion/reset call sites remain compatible; SQLite triggers
// already update the shared counter in the same transaction as the account change.
export function invalidateRegisteredCount(_db){}
export function registerSiteMetricsRoutes(app){
  app.get('/api/site-metrics',async c=>{
    try{
      const metrics=await readSiteMetrics(c.env.DB);
      c.header('Cache-Control','public, max-age=240');
      c.header('Vary','Origin');
      return c.json({success:true,...metrics});
    }catch(e){
      c.header('Cache-Control','no-store');
      console.error('[site metrics read]',e);
      return c.json({error:'站点统计暂不可用'},503);
    }
  });
  app.post('/api/site-metrics/visit',async c=>{
    c.header('Cache-Control','no-store');
    const origin=c.req.header('Origin');
    // Local debugging is read-only; never pollute production PV.
    if(isLocalMetricsOrigin(origin)){
      try{return c.json({success:true,...await readSiteMetrics(c.env.DB)});}
      catch(e){console.error('[site metrics read]',e);return c.json({error:'站点统计暂不可用'},503);}
    }
    if(!allowedOrigins.has(origin))return c.json({error:'不支持的访问来源'},403);
    const limited=await checkIpRateLimit(c,'QBANK_METRICS_IP_LIMIT','qbank:metrics-visit','访问统计请求过于频繁，请稍后重试','METRICS_RATE_LIMITED');
    if(limited)return limited;
    const len=Number(c.req.header('Content-Length')||0);
    if(len>128)return c.json({error:'请求过大'},413);
    const raw=await c.req.text();
    if(raw.length>128)return c.json({error:'请求过大'},413);
    const ids=raw.trim().split(/\r?\n/);
    const [id,visitorId=id]=ids;
    if(ids.length>2||!uuid.test(id)||!uuid.test(visitorId))return c.json({error:'无效访问标识'},400);
    try{return c.json({success:true,...await recordSiteVisit(c.env.DB,id,Date.now(),visitorId)});}
    catch(e){console.error('[site metrics]',e);return c.json({error:'站点统计暂不可用'},503);}
  });
}
