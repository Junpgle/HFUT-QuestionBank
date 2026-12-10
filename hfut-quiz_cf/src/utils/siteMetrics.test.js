import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSiteMetrics,siteMetricsDay,cacheSiteMetrics,readSiteMetricsCache,displayOnlineCount,displayMetricCount} from './siteMetrics.js';

test('concurrent mounts share a visit receipt; failed visits retry safely and later refreshes are read-only',async()=>{
 const ids=[];
 let reads=0;
 const api={
  recordSiteVisit:async id=>{
   ids.push(id);
   if(ids.length===1)throw Error('offline');
   return {day:'2026-11-28',pageViews:3,totalPageViews:10,registeredCount:2,onlineCount:0};
  },
  readSiteMetrics:async()=>{
   reads++;
   return {day:'2026-11-28',pageViews:4,totalPageViews:11,registeredCount:3,onlineCount:2};
  }
 };
 await Promise.allSettled([loadSiteMetrics(api),loadSiteMetrics(api)]);
 assert.equal(ids.length,1);
 const [a,b]=await Promise.all([loadSiteMetrics(api),loadSiteMetrics(api)]);
 assert.equal(ids.length,2);
 assert.equal(ids[0],ids[1]);
 assert.equal(a,b);
 const refreshed=await loadSiteMetrics(api);
 assert.equal(reads,1);
 assert.equal(refreshed.totalPageViews,11);
 assert.equal(refreshed.cached,false);
 assert.notEqual(refreshed,a);
 assert.equal(siteMetricsDay(Date.parse('2026-11-28T16:00:00Z')),'2026-11-29');
});

test('fresh persisted metrics skip read-only fetches across remounts; forced refresh bypasses the cache',async()=>{
 const old=globalThis.localStorage,store=new Map();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
 try{
  const initial={day:'2026-11-28',pageViews:8,totalPageViews:20,registeredCount:4,onlineCount:2};
  cacheSiteMetrics(initial);
  let reads=0;
  const api={
   readSiteMetrics:async()=>{reads++;return {...initial,pageViews:9,totalPageViews:21};},
   recordSiteVisit:async()=>{throw Error('read-only refresh must not record a visit');}
  };
  const cachedResult=loadSiteMetrics(api,{readOnly:true});
  assert.equal(typeof cachedResult?.then,'function','loadSiteMetrics must always return a Promise');
  const cached=await cachedResult;
  assert.equal(reads,0);
  assert.equal(cached.cached,true);
  assert.equal(cached.totalPageViews,20);
  const refreshed=await loadSiteMetrics(api,{readOnly:true,force:true});
  assert.equal(reads,1);
  assert.equal(refreshed.cached,false);
  assert.equal(refreshed.totalPageViews,21);
 }finally{
  if(old===undefined)delete globalThis.localStorage;
  else Object.defineProperty(globalThis,'localStorage',{configurable:true,value:old});
 }
});

test('online count distinguishes unavailable data from a real zero; totals format safely',()=>{
 for(const value of [null,undefined,-1,NaN,'7'])assert.equal(displayOnlineCount(value),null);
 assert.equal(displayOnlineCount(0),1);
 assert.equal(displayOnlineCount(7),7);
 assert.equal(displayMetricCount(null),'获取中');
 assert.equal(displayMetricCount(undefined),'获取中');
 assert.equal(displayMetricCount(0),'0');
 assert.equal(displayMetricCount(1234),'1,234');
});

test('last successful counts persist with their fetch time; legacy cache remains readable and bad responses never overwrite',()=>{
 const old=globalThis.localStorage,store=new Map();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
 try{
  assert.equal(readSiteMetricsCache(),null);
  store.set('qbank:site-metrics:last-success:v1',JSON.stringify({day:'2026-11-26',pageViews:80,registeredCount:527,onlineCount:0}));
  assert.equal(readSiteMetricsCache().totalPageViews,null);
  assert.equal(readSiteMetricsCache().registeredCount,527);
  assert.equal(readSiteMetricsCache().fetchedAt,null);
  const previous={day:'2026-11-27',pageViews:386,totalPageViews:1234,registeredCount:528,onlineCount:0};
  const fresh=cacheSiteMetrics(previous);
  assert.equal(fresh.cached,false);
  assert.ok(Number.isSafeInteger(fresh.fetchedAt));
  assert.deepEqual(readSiteMetricsCache(),{...fresh,cached:true});
  assert.equal(cacheSiteMetrics({...previous,totalPageViews:null}),null);
  assert.equal(readSiteMetricsCache().pageViews,386);
  cacheSiteMetrics({day:'2026-11-28',pageViews:0,totalPageViews:1234,registeredCount:529,onlineCount:2});
  assert.equal(readSiteMetricsCache().pageViews,0);
  assert.equal(readSiteMetricsCache().totalPageViews,1234);
  assert.equal(readSiteMetricsCache().registeredCount,529);
  assert.ok(Number.isSafeInteger(readSiteMetricsCache().fetchedAt));
  store.set('qbank:site-metrics:last-success:v2','broken json');
  assert.equal(readSiteMetricsCache(),null);
 }finally{if(old===undefined)delete globalThis.localStorage;else Object.defineProperty(globalThis,'localStorage',{configurable:true,value:old});}
});
