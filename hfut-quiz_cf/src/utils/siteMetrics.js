// Keep one visit receipt per document, but always allow later read-only refreshes.
const CACHE_KEY='qbank:site-metrics:last-success:v2';
const OLD_CACHE_KEY='qbank:site-metrics:last-success:v1';
let visitId,visitorId,request,visitRecorded=false;
const VISITOR_KEY='qbank:anonymous-visitor:v1';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function getVisitorId(){
  if(visitorId)return visitorId;
  try{
    const stored=globalThis.localStorage?.getItem(VISITOR_KEY);
    if(UUID.test(stored||''))return visitorId=stored;
  }catch{ /* ignore */ }
  visitorId=crypto.randomUUID();
  try{globalThis.localStorage?.setItem(VISITOR_KEY,visitorId);}catch{ /* ignore */ }
  return visitorId;
}
const CACHE_TTL_MS=4*60_000;
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
function normalize(data){
  if(!data||typeof data!=='object')return null;
  const totalPageViews=count(data.totalPageViews),registeredCount=count(data.registeredCount);
  if(registeredCount===null)return null;
  return {
    day:typeof data.day==='string'?data.day:null,
    pageViews:count(data.pageViews),
    totalPageViews,
    registeredCount,
    todayVisitors:count(data.todayVisitors),
    onlineCount:count(data.onlineCount),
    fetchedAt:count(data.fetchedAt)
  };
}
export function readSiteMetricsCache(){
  try{
    const storage=globalThis.localStorage;
    const raw=JSON.parse(storage?.getItem(CACHE_KEY)||storage?.getItem(OLD_CACHE_KEY)||'null'),data=normalize(raw);
    return data?{...data,cached:true}:null;
  }catch{return null;}
}
export function cacheSiteMetrics(raw){
  const normalized=normalize(raw);
  if(!normalized||normalized.totalPageViews===null)return null;
  const data={...normalized,fetchedAt:Date.now()};
  try{globalThis.localStorage?.setItem(CACHE_KEY,JSON.stringify(data));}catch{ /* ignore */ }
  return {...data,cached:false};
}
export function loadSiteMetrics(api,{readOnly=false,force=false}={}){
  if(request)return request;
  if(!readOnly){if(!visitId)visitId=crypto.randomUUID();getVisitorId();}
  const shouldRecordVisit=!readOnly&&!visitRecorded;
  // The first production visit must still be recorded once per document.
  // Subsequent reads can reuse the persisted snapshot across component remounts.
  if(!shouldRecordVisit&&!force){
    const cached=readSiteMetricsCache(),age=Date.now()-Number(cached?.fetchedAt);
    if(cached&&Number.isFinite(age)&&age>=0&&age<CACHE_TTL_MS)return Promise.resolve(cached);
  }
  request=(shouldRecordVisit?api.recordSiteVisit(visitId,visitorId):api.readSiteMetrics()).then(data=>{
    const fresh=cacheSiteMetrics(data);
    if(!fresh)throw Error('站点统计响应异常或后端尚未更新');
    if(shouldRecordVisit)visitRecorded=true;
    return fresh;
  }).finally(()=>{request=null;});
  return request;
}
export function siteMetricsDay(now=Date.now()){return new Date(now+8*3600000).toISOString().slice(0,10);}
export function displayOnlineCount(value){
  const n=count(value);
  return n===null?null:Math.max(1,n);
}
export function displayMetricCount(value){const n=count(value);return n===null?'获取中':n.toLocaleString('zh-CN');}
