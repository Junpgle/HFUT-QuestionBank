import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mergeUserProgress,validateOps,diffProgress} from './progress-merge.js';
function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec('CREATE TABLE UserProgress(user_id INTEGER PRIMARY KEY,brushed_ids TEXT,memorized_ids TEXT,mastered_ids TEXT,wrong_ids TEXT,favorite_ids TEXT,history TEXT,updated_at TEXT); CREATE TABLE PrivateBanks(bank_id TEXT PRIMARY KEY,owner_id INTEGER,is_active INTEGER); CREATE TABLE PrivateBankGrants(user_id INTEGER,bank_id TEXT,revoked_at TEXT)');
 const db={prepare(query){return {bind(...args){return {first:async()=>sql.prepare(query).get(...args),all:async()=>({results:sql.prepare(query).all(...args)}),run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})};}};}};
 return {db,sql};
}
test('private-bank history never persists question content locally or in the cloud progress row',async()=>{
 const {normalizeProgress}=await import('./progress-merge.js');
 const privateHistory={id:'attempt-private',questionId:'PRV-alpha-Q1',timestamp:'2026-12-06T10:00:00.000Z',action:'answer',isCorrect:false,answerRevisionVersion:3,countMastered:false,questionTitle:'私密题干不能落盘',wrongOptionTexts:['私密选项'],userAnswer:'私密答案',category:'内部课程'};
 const normalized=normalizeProgress({history:[privateHistory]});
 assert.deepEqual(normalized.history,[{id:'attempt-private',questionId:'PRV-alpha-Q1',timestamp:'2026-12-06T10:00:00.000Z',action:'answer',isCorrect:false,answerRevisionVersion:3,countMastered:false}]);
 const {db,sql}=fixture();
 sql.prepare('INSERT INTO PrivateBanks(bank_id,owner_id,is_active) VALUES(?,?,1)').run('alpha',7);
 sql.prepare('INSERT INTO UserProgress(user_id,brushed_ids,memorized_ids,mastered_ids,wrong_ids,favorite_ids,history,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(7,'[]','[]','[]','[]','[]',JSON.stringify([privateHistory]),'2026-12-06T10:00:00.000Z');
 await mergeUserProgress(db,7);
 const stored=JSON.parse(sql.prepare('SELECT history FROM UserProgress WHERE user_id=7').get().history);
 assert.deepEqual(stored,normalized.history);
 assert.equal(JSON.stringify(stored).includes('私密题干'),false);
 sql.close();
});

test('private progress sync requires a current grant for new events and deleted banks reject stale IDs',async()=>{
 const {db,sql}=fixture();
 sql.prepare('INSERT INTO PrivateBanks(bank_id,owner_id,is_active) VALUES(?,?,1)').run('alpha',1);
 sql.prepare('INSERT INTO PrivateBankGrants(user_id,bank_id,revoked_at) VALUES(?,?,NULL)').run(2,'alpha');
 const first=await mergeUserProgress(db,2,{legacy:{brushedIds:['PRV-alpha-Q1','L1-1'],history:[{id:'h1',questionId:'PRV-alpha-Q1',timestamp:'2026-12-06T10:00:00.000Z',isCorrect:true}]}});
 assert.deepEqual(first.brushedIds,['L1-1','PRV-alpha-Q1']);
 assert.equal(first.history.length,1);
 sql.prepare('UPDATE PrivateBankGrants SET revoked_at=? WHERE user_id=? AND bank_id=?').run('2026-12-06T11:00:00.000Z',2,'alpha');
 const staleLegacy=await mergeUserProgress(db,2,{legacy:{brushedIds:['PRV-alpha-Q1','L1-2']}});
 assert.deepEqual(staleLegacy.brushedIds,['L1-1','L1-2','PRV-alpha-Q1']);
 assert.equal(staleLegacy.history.length,1);
 assert.equal(staleLegacy.history[0].questionId,'PRV-alpha-Q1');
 const staleOps=diffProgress({}, {favoriteIds:['PRV-alpha-Q1']});
 const ignored=await mergeUserProgress(db,2,{ops:staleOps});
 assert.deepEqual(ignored.favoriteIds,[]);
 sql.prepare('UPDATE PrivateBankGrants SET revoked_at=NULL WHERE user_id=? AND bank_id=?').run(2,'alpha');
 const reauthorized=await mergeUserProgress(db,2,{ops:diffProgress({}, {favoriteIds:['PRV-alpha-Q1']})});
 assert.deepEqual(reauthorized.favoriteIds,['PRV-alpha-Q1']);
 assert.deepEqual(reauthorized.brushedIds,['L1-1','L1-2','PRV-alpha-Q1']);
 sql.prepare('DELETE FROM PrivateBanks WHERE bank_id=?').run('alpha');
 const ownerStale=await mergeUserProgress(db,1,{legacy:{brushedIds:['PRV-alpha-Q1','L1-3']}});
 assert.deepEqual(ownerStale.brushedIds,['L1-3']);
 sql.close();
});

test('concurrent devices merge rather than replace; explicit removals supported',async()=>{
 const {db,sql}=fixture();
 await Promise.all([mergeUserProgress(db,1,{ops:diffProgress({}, {brushedIds:['MG-1'],wrongIds:['MG-1']})}),mergeUserProgress(db,1,{ops:diffProgress({}, {brushedIds:['MG-2'],favoriteIds:['MG-2']})})]);
 const before=await mergeUserProgress(db,1);
 assert.deepEqual(before.brushedIds,['MG-1','MG-2']);
 const after=await mergeUserProgress(db,1,{ops:diffProgress(before,{...before,wrongIds:[],favoriteIds:[]})});
 assert.deepEqual(after.wrongIds,[]);assert.deepEqual(after.favoriteIds,[]);
 await mergeUserProgress(db,1,{legacy:{brushedIds:['MG-3']}});
 assert.deepEqual((await mergeUserProgress(db,1)).brushedIds,['MG-1','MG-2','MG-3']);
 assert.deepEqual((await mergeUserProgress(db,2)).brushedIds,[]);sql.close();
});
test('reject unknown fields and custom IDs before write',()=>{
 assert.throws(()=>validateOps([{id:crypto.randomUUID(),field:'wrongIds',key:'custom_x-Q1',value:'custom_x-Q1'}]));
 assert.throws(()=>validateOps([{id:crypto.randomUUID(),field:'bad',key:'MG-1',value:null}]));
 assert.equal(validateOps(diffProgress({}, {wrongIds:['MG-1']})).length,1);
});

test('Hanzi alias canonicalization on backend avoids resurrecting removed favorite',async()=>{const {normalizeProgress,applyOps}=await import('./progress-merge.js');assert.deepEqual(normalizeProgress({brushedIds:['CQL-HANZI-62','CQL-HANZI-99']}).brushedIds,['CQL-HANZI-99']);assert.deepEqual(applyOps({favoriteIds:['CQL-HANZI-9']},[{field:'favoriteIds',key:'CQL-HANZI-255',value:null}]).favoriteIds,[]);});

test('private answer revision markers survive duplicate history normalization and cloud merges',async()=>{
 const {normalizeProgress,mergeLegacy}=await import('./progress-merge.js');
 const base={id:'private-attempt',questionId:'PRV-alpha-Q1',timestamp:'2026-12-07T10:00:00.000Z',action:'answer',isCorrect:true};
 const revised={...base,answerRevisionVersion:4,countMastered:false};
 const sameVersionWithoutFlag={...base,answerRevisionVersion:4};
 for(const history of [[base,revised],[revised,base],[sameVersionWithoutFlag,revised],[revised,sameVersionWithoutFlag]]){
  const normalized=normalizeProgress({history});
  assert.equal(normalized.history.length,1);
  assert.equal(normalized.history[0].answerRevisionVersion,4);
  assert.equal(normalized.history[0].countMastered,false);
 }
 const merged=mergeLegacy({history:[{...base,answerRevisionVersion:5}]},{history:[base]});
 assert.equal(merged.history.length,1);
 assert.equal(merged.history[0].answerRevisionVersion,5);
});
