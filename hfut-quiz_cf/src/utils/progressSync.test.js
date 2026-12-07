import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJournal,observeJournal,acknowledgeOps,reconcileProgress,applyOps,mergeLegacy,historyKey,mergeJournalWrite,needsInitialProgressRead,parseProgressRead,normalizeProgress} from './progressSync.js';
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
