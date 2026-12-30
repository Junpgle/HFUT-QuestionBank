import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJournal,observeJournal,acknowledgeOps,reconcileProgress,applyOps,mergeLegacy,historyKey,mergeJournalWrite,needsInitialProgressRead,parseProgressRead,normalizeProgress,hasCompleteProgress,validateProgressSync,syncProgressBatches,nextSyncAt,needsJournalRefresh} from './progressSync.js';
const h=(id,q='MG-1')=>({id,questionId:q,timestamp:'2026-11-28T00:00:00Z'});
test('first migration adds local records, never infers deletion of unseen cloud rows',()=>{
 const j=makeJournal({brushedIds:['MG-1','custom_x-Q1']});
 const cloud=applyOps({brushedIds:['MG-2']},j.pending);
 assert.deepEqual(cloud.brushedIds,['MG-1','MG-2']);
});
test('upload acknowledgement cannot discard edits made during request',()=>{
 const j=makeJournal({wrongIds:['MG-1']});
 const sent=j.pending.map(o=>o.id);
 const next=observeJournal(j,{wrongIds:[],favoriteIds:['MG-2']});
 const remaining=acknowledgeOps(next.pending,sent);
 assert.equal(remaining.length,2);
 const view=reconcileProgress({wrongIds:['MG-1'],brushedIds:['MG-3']},next.view,remaining);
 assert.deepEqual(view.wrongIds,[]);assert.deepEqual(view.favoriteIds,['MG-2']);assert.deepEqual(view.brushedIds,['MG-3']);
});
test('legacy snapshot cannot erase records and distinct history survives timestamp collision',()=>{
 const x=mergeLegacy({brushedIds:['MG-1'],history:[h(1)]},{brushedIds:['MG-2'],history:[h(1,'MG-2')]});
 assert.deepEqual(x.brushedIds,['MG-1','MG-2']);assert.equal(x.history.length,2);
 assert.notEqual(historyKey(x.history[0]),historyKey(x.history[1]));
});

test('journal writes from different tabs retain unsent operations; acknowledgements are exact',()=>{
 const initial={...makeJournal({}),userId:1};
 const a=observeJournal(initial,{brushedIds:['MG-1']});
 const b=observeJournal(initial,{brushedIds:['MG-2']});
 const stored=mergeJournalWrite(a,initial,b);
 assert.deepEqual(stored.view.brushedIds,['MG-1','MG-2']);
 assert.equal(stored.pending.length,2);
 const after={...a,pending:[],view:{...a.view}};
 const merged=mergeJournalWrite(stored,a,after,'remote',{brushedIds:['MG-1']},a.pending.map(o=>o.id));
 assert.deepEqual(merged.view.brushedIds,['MG-1','MG-2']);assert.equal(merged.pending.length,1);
});

test('empty local progress requires a cloud read even if journal had a recent lastPull',()=>{
 assert.equal(needsInitialProgressRead({lastPull:Date.now()},false),true);
 assert.equal(needsInitialProgressRead({},true),false);
 assert.equal(needsInitialProgressRead({brushedIds:['MG-1']},false),false);
});
test('read-only recovery validates cloud shape and preserves explicit pending operations',()=>{
 const cloud=normalizeProgress({brushedIds:['MG-1','MG-2'],history:[h('cloud')]});
 const read=parseProgressRead({found:true,progress:cloud});
 const view=reconcileProgress(read,{},[{id:'remove-1',field:'brushedIds',key:'MG-1',value:null},{id:'add-3',field:'brushedIds',key:'MG-3',value:'MG-3'}]);
 assert.deepEqual(view.brushedIds,['MG-2','MG-3']);
 assert.equal(view.history.length,1);
 assert.deepEqual(parseProgressRead({found:false}),normalizeProgress({}));
 assert.throws(()=>parseProgressRead({found:true,progress:{}}));
 assert.throws(()=>parseProgressRead({}));
});

test('云同步历史去重时保留较新的私有题目答案修订版本',()=>{
 const base={id:'private-attempt',questionId:'PRV-alpha-Q1',timestamp:'2026-12-07T10:00:00.000Z',action:'answer',isCorrect:true};
 const revised={...base,answerRevisionVersion:4,countMastered:false};
 const sameVersionWithoutFlag={...base,answerRevisionVersion:4};
 for(const history of [[base,revised],[revised,base],[sameVersionWithoutFlag,revised],[revised,sameVersionWithoutFlag]]){
  const normalized=normalizeProgress({history});
  assert.equal(normalized.history.length,1);
  assert.equal(normalized.history[0].answerRevisionVersion,4);
  assert.equal(normalized.history[0].countMastered,false);
 }
});

test('本地与云端合并同一条历史时不会丢失答案修订标记',()=>{
 const base={id:'private-attempt',questionId:'PRV-alpha-Q1',timestamp:'2026-12-07T10:00:00.000Z',action:'answer',isCorrect:true};
 const merged=mergeLegacy(
  {history:[{...base,answerRevisionVersion:5}]},
  {history:[base]}
 );
 assert.equal(merged.history.length,1);
 assert.equal(merged.history[0].answerRevisionVersion,5);
});

test('登录和同步区分空进度与残缺响应，缺少任何一项都不能确认上传',()=>{
 const progress=normalizeProgress({});
 const response={progressProtocol:2,progress,ack:['sent']};
 const sent=[{id:'sent'}];
 assert.equal(hasCompleteProgress(progress),true);
 assert.doesNotThrow(()=>validateProgressSync(response,sent));
 for(const missing of [null,undefined,{},...Object.keys(progress).map(k=>({...progress,[k]:null}))]){
   assert.equal(hasCompleteProgress(missing),false);
   assert.throws(()=>validateProgressSync({...response,progress:missing},sent),/不完整/);
 }
 for(const ack of [[],['other'],['sent','later'],['sent','sent']]){
   assert.throws(()=>validateProgressSync({...response,ack},sent),/确认/);
 }
});

test('断网重试期间另一台设备也提交答题，已撤销的收藏不能被旧确认恢复',()=>{
 const initial=makeJournal({favoriteIds:['MG-1'],history:[h('local')]});
 const sent=initial.pending;
 const edited=observeJournal(initial,{history:[h('local'),h('later')]});
 const other={history:[h('other')],brushedIds:['MG-2']};
 const progress=applyOps(applyOps(other,sent),sent);
 const ack=sent.map(op=>op.id);
 validateProgressSync({progressProtocol:2,progress,ack},sent);
 const pending=acknowledgeOps(edited.pending,ack);
 const merged=reconcileProgress(progress,edited.view,pending);
 assert.deepEqual(merged.favoriteIds,[]);
 assert.deepEqual(merged.brushedIds,['MG-2']);
 assert.deepEqual(merged.history.map(row=>row.id).sort(),['later','local','other']);
 assert.equal(pending.length,2);
});

test('500 条窗口按时间和记录键共同截断，保留同毫秒溢出的记录并尊重删除',()=>{
 const history=Array.from({length:502},(_,i)=>h(String(i).padStart(3,'0')));
 const cloud=normalizeProgress({history:history.slice(1)},500);
 const view=reconcileProgress(cloud,{history},[]);
 assert.equal(view.history.length,501);
 assert.equal(view.history.at(-1).id,'501');
 assert.ok(!view.history.some(row=>row.id==='000'));
 const remove={field:'history',key:historyKey(history[501]),value:null,id:'delete'};
 assert.deepEqual(reconcileProgress(cloud,{history},[remove]),cloud);
});

test('连续上传积压，保留上传期间的新记录且不重复发送统计',async()=>{
 const sizes=[];
 let pending=3001;
 await syncProgressBatches({includeProgress:true,includeStats:true},async options=>{
   const uploaded=Math.min(pending,options.batchLimit??1500);
   const backlog=pending-uploaded;
   sizes.push(uploaded);
   if(sizes.length>1)assert.ok(!options.includeStats&&!options.heartbeat);
   pending=backlog+1;
   return {success:true,uploaded,backlog};
 });
 assert.deepEqual(sizes,[1500,1500,1]);
 assert.equal(pending,3);
});
test('离页只上传一次，后续批次失败立即停止',async()=>{
 for(const keepalive of [true,false]){
   let calls=0;
   const result=await syncProgressBatches({keepalive},async()=>++calls===1?{success:true,uploaded:100,backlog:3000}:null);
   assert.equal(calls,keepalive?1:2);
   if(!keepalive)assert.equal(result,null);
 }
});

test('旧积压超过五分钟也不会在请求结束后零延迟重试',()=>{
 const stale={dirtySince:1,lastChange:2};
 assert.equal(nextSyncAt(stale,600000,0,600000),630000);
 assert.equal(nextSyncAt(stale,600000,720000,600000),720000);
});
test('同一批待上传删除操作无需重新回填，其他标签页的更新仍需读取',()=>{
 const local=observeJournal({...makeJournal({}),view:normalizeProgress({wrongIds:['MG-1']})},{});
 assert.equal(needsJournalRefresh(structuredClone(local),local),false);
 assert.equal(needsJournalRefresh({...local,lastPull:123},local),true);
 assert.equal(needsJournalRefresh({...local,pending:[{...local.pending[0],id:'new'}]},local),true);
});
