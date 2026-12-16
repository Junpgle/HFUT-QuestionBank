import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {chinaDay,recordSiteVisit,readSiteMetrics,readOnlineCount,invalidateRegisteredCount,registerSiteMetricsRoutes} from './site-metrics.js';
function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("CREATE TABLE SystemConfig(key TEXT PRIMARY KEY,value TEXT); CREATE TABLE Users(id INTEGER PRIMARY KEY,email_verified INTEGER); INSERT INTO Users VALUES(1,1),(2,0),(3,1); CREATE TABLE UserPresence(user_id INTEGER,last_seen TEXT); INSERT INTO UserPresence VALUES(1,'2026-11-28T15:59:00Z');");
 sql.exec(readFileSync(new URL('../migrations/0003_site_metrics.sql',import.meta.url),'utf8'));
 // Install the complete production migration against the real dependent table shapes.
 sql.exec("CREATE TABLE LearningEvents(subject TEXT); CREATE TABLE PrivateBanks(bank_id TEXT); CREATE TABLE PrivateBankSessions(bank_id TEXT,user_id INTEGER); CREATE TABLE PrivateBankGrants(invite_id TEXT); CREATE TABLE UserProgress(brushed_ids TEXT,wrong_ids TEXT,mastered_ids TEXT,memorized_ids TEXT,favorite_ids TEXT,history TEXT);");
 sql.exec(readFileSync(new URL('../migrations/0012_d1_read_optimization.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('../migrations/0016_site_daily_visitors.sql',import.meta.url),'utf8'));
 const statements=[];
 const db={prepare(q){statements.push(q);const stmt=(args)=>({run(){return {results:q.startsWith('SELECT')?sql.prepare(q).all(...args):(sql.prepare(q).run(...args),[])}}});return {...stmt([]),bind:(...args)=>stmt(args)};},async batch(s){sql.exec('BEGIN');try{const out=s.map(x=>x.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 return {db,sql,statements};
}
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test('PV counts independent loads, deduplicates retries, resets at China midnight',async()=>{
 const {db,sql}=fixture(),t=Date.parse('2026-11-28T15:59:59Z');
 assert.equal(chinaDay(t),'2026-11-28');assert.equal(chinaDay(t+1000),'2026-11-29');
 assert.deepEqual(await recordSiteVisit(db,id(1),t),{day:'2026-11-28',pageViews:1,totalPageViews:1,measuredPageViews:1,historicalPageViewsEstimate:0,todayVisitors:1,registeredCount:2,onlineCount:1});
 assert.equal((await recordSiteVisit(db,id(1),t)).pageViews,1);
 assert.equal((await recordSiteVisit(db,id(2),t)).pageViews,2);
 assert.equal((await recordSiteVisit(db,id(1),t+1000)).pageViews,0);
 assert.equal((await recordSiteVisit(db,id(3),t+1000)).pageViews,1);
 sql.exec('UPDATE Users SET email_verified=1 WHERE id=2');
 invalidateRegisteredCount(db);assert.equal((await recordSiteVisit(db,id(3),t+2000)).registeredCount,3);
 assert.equal(sql.prepare('SELECT SUM(page_views) AS n FROM SiteDailyMetrics').get().n,3);
 await assert.rejects(recordSiteVisit(db,'invalid',t));sql.close();
});
test('visit route rejects untrusted origins and malformed receipts',async()=>{
 let handler;registerSiteMetricsRoutes({get:()=>{},post:(_path,h)=>handler=h});
 const call=(origin,body)=>handler({req:{header:k=>k==='Origin'?origin:null,text:async()=>body},header:()=>{},json:(body,status=200)=>({body,status})});
 assert.equal((await call('https://elsewhere.example',id(1))).status,403);
 assert.equal((await call('https://qbank.junpgle.me','bad')).status,400);
});

test('cumulative totals survive midnight and read-only requests never increase PV',async()=>{
 const {db,sql}=fixture(),t=Date.parse('2026-11-28T15:59:59Z');
 assert.equal((await readSiteMetrics(db,t)).totalPageViews,0);
 await recordSiteVisit(db,id(1),t);await recordSiteVisit(db,id(2),t+1000);
 const result=await readSiteMetrics(db,t+1000);
 assert.equal(result.pageViews,1);assert.equal(result.totalPageViews,2);
 assert.equal((await recordSiteVisit(db,id(1),t+1000)).totalPageViews,2);
 let get,post;registerSiteMetricsRoutes({get:(_p,h)=>get=h,post:(_p,h)=>post=h});
 const headers={};
 const ctx={env:{DB:db},req:{header:k=>k==='Origin'?'http://localhost:5173':null,text:async()=>id(3)},header:(key,value)=>{headers[key]=value;},json:(body,status=200)=>({body,status})};
 assert.equal((await get(ctx)).body.totalPageViews,2);
 assert.equal(headers['Cache-Control'],'public, max-age=240');
 assert.equal(headers.Vary,'Origin');
 assert.equal((await post(ctx)).body.totalPageViews,2);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM SitePageViews').get().n,2);
 sql.close();
});

test('estimated history is added once and kept separate from measured visits',async()=>{
 const {db,sql}=fixture(),t=Date.parse('2026-11-28T15:59:59Z');
 sql.exec("INSERT INTO SystemConfig(key,value) VALUES('historical_page_views_estimate','10')");
 const first=await recordSiteVisit(db,id(1),t);
 assert.equal(first.totalPageViews,11);assert.equal(first.measuredPageViews,1);assert.equal(first.historicalPageViewsEstimate,10);
 const retry=await recordSiteVisit(db,id(1),t);
 assert.equal(retry.totalPageViews,11);
 const next=await recordSiteVisit(db,id(2),t+1000);
 assert.equal(next.totalPageViews,12);assert.equal(next.pageViews,1);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM SitePageViews').get().n,2);
 sql.exec("UPDATE SystemConfig SET value='invalid' WHERE key='historical_page_views_estimate'");
 assert.equal((await readSiteMetrics(db,t+1000)).totalPageViews,2);
 sql.close();
});

test('online snapshot is shared by DB wrappers and refreshes only after five minutes',async()=>{
 const {db,sql,statements}=fixture(),t=Date.parse('2026-11-28T15:59:59Z');
 const peer={...db};
 assert.equal(await readOnlineCount(db,t),1);
 sql.prepare('INSERT INTO UserPresence VALUES(?,?)').run(2,new Date(t+200000).toISOString());
 // Keep both accounts active when the five-minute snapshot is refreshed.
 sql.prepare('UPDATE UserPresence SET last_seen=? WHERE user_id=1').run(new Date(t+240000).toISOString());
 assert.equal(await readOnlineCount(peer,t+1000),1);
 assert.equal((await readSiteMetrics(peer,t+299999)).onlineCount,1);
 assert.equal(await readOnlineCount(peer,t+300000),2);
 assert.equal(statements.filter(q=>q.includes('COUNT(*) FROM UserPresence')).length,2);
 assert.ok(sql.prepare("EXPLAIN QUERY PLAN SELECT COUNT(*) FROM UserPresence WHERE last_seen>?").all('').some(r=>r.detail.includes('idx_user_presence_last_seen')));
 sql.close();
});
test('verified counter tracks lifecycle, backfill is idempotent, duplicate receipts remain exact',async()=>{
 const {db,sql}=fixture(),t=Date.parse('2026-11-28T15:59:59Z');
 assert.equal((await readSiteMetrics(db,t)).registeredCount,2);
 sql.exec("INSERT INTO Users VALUES(4,1),(5,0),(6,NULL); UPDATE Users SET email_verified=1 WHERE id=5; UPDATE Users SET email_verified=1 WHERE id=5; UPDATE Users SET email_verified=0 WHERE id=1; DELETE FROM Users WHERE id IN (3,6);");
 assert.equal((await readSiteMetrics(db,t)).registeredCount,2);
 await recordSiteVisit(db,id(1),t);await recordSiteVisit(db,id(1),t);await recordSiteVisit(db,id(2),t+1000);
 sql.exec(readFileSync(new URL('../migrations/0012_d1_read_optimization.sql',import.meta.url),'utf8'));
 const metrics=await readSiteMetrics(db,t+1000);
 assert.equal(metrics.registeredCount,2);assert.equal(metrics.measuredPageViews,2);
 sql.exec("DELETE FROM Users WHERE id=4; UPDATE SiteDailyMetrics SET page_views=page_views+2 WHERE day='2026-11-29';");
 const after=await readSiteMetrics(db,t+1000);assert.equal(after.registeredCount,1);assert.equal(after.measuredPageViews,4);
 sql.close();
});


test('today visitors deduplicate a browser across page loads and reset at China midnight',async()=>{
 const {db,sql}=fixture(),t=Date.parse('2026-11-28T15:00:00Z'),browserA=id(100),browserB=id(101);
 const first=await recordSiteVisit(db,id(1),t,browserA);
 assert.equal(first.todayVisitors,1);
 const second=await recordSiteVisit(db,id(2),t+1000,browserA);
 assert.equal(second.pageViews,2);
 assert.equal(second.todayVisitors,1);
 const third=await recordSiteVisit(db,id(3),t+2000,browserB);
 assert.equal(third.pageViews,3);
 assert.equal(third.todayVisitors,2);
 const nextDay=await recordSiteVisit(db,id(4),t+3600000,browserA);
 assert.equal(nextDay.pageViews,1);
 assert.equal(nextDay.todayVisitors,1);
 const repeated=await recordSiteVisit(db,id(5),t+3601000,browserA);
 assert.equal(repeated.todayVisitors,1);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM SiteDailyVisitors').get().n,3);
 sql.close();
});

test('visit route accepts separate page and stable visitor IDs',async()=>{
 const {db}=fixture();let handler;
 registerSiteMetricsRoutes({get:()=>{},post:(_path,h)=>handler=h});
 const ids=id(200)+'\n'+id(201);
 const ctx={env:{DB:db},req:{header:k=>k==='Origin'?'https://qbank.junpgle.me':null,text:async()=>ids},header:()=>{},json:(body,status=200)=>({body,status})};
 const response=await handler(ctx);
 assert.equal(response.status,200);
 assert.equal(response.body.todayVisitors,1);
 const repeated=await handler({...ctx,req:{...ctx.req,text:async()=>id(202)+'\n'+id(201)}});
 assert.equal(repeated.body.todayVisitors,1);
});
