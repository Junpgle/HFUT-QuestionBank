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

test('创新创业等价组在云端规范化：旧 OLD 题号并入 groupKey，删除 groupKey 不会复活旧记录',async()=>{
 const {normalizeProgress,applyOps}=await import('./progress-merge.js');
 const normalized=normalizeProgress({
  brushedIds:['OLD-99-167','L7-2'],
  wrongIds:['OLD-99-15','OLD-99-1'],
  masteredIds:['OLD-99-762','OLD-99-761'],
  favoriteIds:['OLD-99-725','OLD-99-724'],
  history:[{id:'old-history',questionId:'OLD-99-167',timestamp:'2026-12-01T00:00:00.000Z',action:'answer',isCorrect:false}]
 });
 assert.deepEqual(normalized.brushedIds,['L7-2']);
 assert.deepEqual(normalized.wrongIds,['OLD-99-1']);
 assert.deepEqual(normalized.masteredIds,['OLD-99-761']);
 assert.deepEqual(normalized.favoriteIds,['OLD-99-724']);
 assert.equal(normalized.history[0].questionId,'OLD-99-167','历史原始题号保持不变');
 assert.deepEqual(applyOps({wrongIds:['OLD-99-167']},[{id:crypto.randomUUID(),field:'wrongIds',key:'L7-2',value:null}]).wrongIds,[]);
 assert.deepEqual(applyOps({favoriteIds:['OLD-99-167']},[{id:crypto.randomUUID(),field:'favoriteIds',key:'OLD-99-167',value:null}]).favoriteIds,[]);
});

test('已掌握题目移除旧题号错题后不会因云端旧别名反复回弹入队',async()=>{
 const {db,sql}=fixture();
 const history=[{id:'wrong-old',questionId:'OLD-99-167',timestamp:'2026-12-01T00:00:00.000Z',action:'answer',isCorrect:false}];
 sql.prepare('INSERT INTO UserProgress(user_id,brushed_ids,memorized_ids,mastered_ids,wrong_ids,favorite_ids,history,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(
  9,JSON.stringify(['OLD-99-167']),'[]',JSON.stringify(['L7-2']),JSON.stringify(['OLD-99-167']),JSON.stringify(['OLD-99-167']),JSON.stringify(history),'2026-12-02T00:00:00.000Z'
 );
 // 首次同步即使没有新操作，也会把旧数据迁移为 groupKey 并落库。
 const migrated=await mergeUserProgress(db,9);
 assert.deepEqual(migrated.brushedIds,['L7-2']);
 assert.deepEqual(migrated.masteredIds,['L7-2']);
 assert.deepEqual(migrated.wrongIds,['L7-2']);
 assert.deepEqual(migrated.favoriteIds,['L7-2']);
 const storedBefore=sql.prepare('SELECT * FROM UserProgress WHERE user_id=9').get();
 assert.deepEqual(JSON.parse(storedBefore.wrong_ids),['L7-2']);
 assert.deepEqual(JSON.parse(storedBefore.favorite_ids),['L7-2']);
 // 前端按“已掌握→移出错题”和取消收藏产生 groupKey 删除操作；云端确认后不得重新出现旧题号。
 const ops=[
  {id:crypto.randomUUID(),field:'wrongIds',key:'L7-2',value:null},
  {id:crypto.randomUUID(),field:'favoriteIds',key:'L7-2',value:null}
 ];
 const after=await mergeUserProgress(db,9,{ops});
 assert.deepEqual(after.wrongIds,[]);
 assert.deepEqual(after.favoriteIds,[]);
 const storedAfter=sql.prepare('SELECT wrong_ids,favorite_ids,history FROM UserProgress WHERE user_id=9').get();
 assert.deepEqual(JSON.parse(storedAfter.wrong_ids),[]);
 assert.deepEqual(JSON.parse(storedAfter.favorite_ids),[]);
 assert.equal(JSON.parse(storedAfter.history)[0].questionId,'OLD-99-167');
 // 后续空同步返回稳定结果，前端不会再次生成同一删除操作。
 const stable=await mergeUserProgress(db,9,{ops:[]});
 assert.deepEqual(stable.wrongIds,[]);
 assert.deepEqual(stable.favoriteIds,[]);
 assert.deepEqual(stable.brushedIds,['L7-2']);
 sql.close();
});

test('超大历史记录按字节上限从最旧记录裁剪，结果与落库一致',async()=>{
 const {db,sql}=fixture();
 const title='a'.repeat(4200);
 const history=[];
 for(let i=0;i<500;i+=1){
  history.push({id:`hist-${i}`,questionId:`MG-${i+1}`,timestamp:new Date(Date.UTC(2026,0,1,0,0,0)-i*60000).toISOString(),action:'answer',isCorrect:i%2===0,questionTitle:title,userAnswer:'A'});
 }
 sql.prepare('INSERT INTO UserProgress(user_id,brushed_ids,memorized_ids,mastered_ids,wrong_ids,favorite_ids,history,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(1,'[]','[]','[]','[]','[]',JSON.stringify(history),'2026-01-01T00:00:00.000Z');
 assert.ok(new TextEncoder().encode(JSON.stringify(history)).length>1_500_000);
 const op={id:crypto.randomUUID(),field:'history',key:JSON.stringify(['hist-new','MG-1','2026-12-30T00:00:00.000Z']),value:{id:'hist-new',questionId:'MG-1',timestamp:'2026-12-30T00:00:00.000Z',action:'answer',isCorrect:true}};
 const merged=await mergeUserProgress(db,1,{ops:[op]});
 const stored=sql.prepare('SELECT history FROM UserProgress WHERE user_id=1').get();
 assert.ok(new TextEncoder().encode(JSON.stringify(merged)).length<=1_500_000);
 assert.equal(merged.history.length<500,true);
 assert.equal(merged.history[0].id,'hist-new');
 assert.equal(merged.history.at(-1).id,`hist-${merged.history.length-2}`);
 assert.deepEqual(JSON.parse(stored.history),merged.history);
 assert.equal(new TextEncoder().encode(JSON.stringify(JSON.parse(stored.history))).length<=1_500_000,true);
 sql.close();
});
