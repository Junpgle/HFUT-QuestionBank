import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HANZI_ALIASES,HANZI_RETIRED,HANZI_CHANGES,migrateHanziHistory,hanziSeen,HANZI_REVISION} from './hanziRevision.js';
import {normalizeProgress,applyOps} from './progressSync.js';
import {replayEvents} from '../learning/scheduler.js';
const bank=JSON.parse(readFileSync(new URL('../../public/cql-hanzi.json',import.meta.url),'utf8'));
test('teacher revision stable IDs and valid answers',()=>{assert.equal(bank.length,228);assert.equal(new Set(bank.map(q=>q.id)).size,228);assert.equal(Object.keys(HANZI_ALIASES).length,9);assert.equal(HANZI_RETIRED.size,29);assert.equal(HANZI_CHANGES.filter(c=>c.primary).length,6);for(const id of Object.values(HANZI_ALIASES))assert.ok(bank.some(q=>q.id===id));for(const q of bank){assert.ok(q.rawAnswer.every(i=>i>=0&&i<q.options.length));assert.ok(q.explanation);}});
test('ordinary and smart learning preserve alias progress',()=>{const [old,id]=Object.entries(HANZI_ALIASES)[0];assert.deepEqual(normalizeProgress({brushedIds:[old,id]}).brushedIds,[id]);assert.deepEqual(applyOps({favoriteIds:[old]},[{field:'favoriteIds',key:id,value:null}]).favoriteIds,[]);assert.equal(migrateHanziHistory([{questionId:old}])[0].questionId,id);const state=replayEvents([{kind:'intro',id:'event',at:Date.now(),questionId:old}]);assert.ok(state.cards[id]);assert.equal(state.cards[old],undefined);});

test('known older merges also migrate, ambiguous missing image does not',()=>{assert.equal(HANZI_ALIASES['CQL-HANZI-62'],'CQL-HANZI-99');assert.equal(HANZI_ALIASES['CQL-HANZI-91'],'CQL-HANZI-97');assert.equal(HANZI_ALIASES['CQL-HANZI-103'],'CQL-HANZI-254');assert.ok(HANZI_RETIRED.has('CQL-HANZI-108'));});

test('只提醒真正变化的六题与有明确旧版证据的两题',()=>{
  assert.equal(HANZI_CHANGES.length,8);
  for(const id of ['CQL-HANZI-255','CQL-HANZI-102','CQL-HANZI-123']){
    assert.equal(hanziSeen(id,new Set([id]),[{questionId:id}]),false);
  }
  for(const [id,old] of [['CQL-HANZI-252','CQL-HANZI-257'],['CQL-HANZI-144','CQL-HANZI-256']]){
    const at=Date.parse('2026-12-03T12:00:00+08:00');
    const timestamp=new Date(at).toISOString();
    assert.equal(hanziSeen(id,new Set([id]),[{questionId:id,timestamp}]),false);
    assert.equal(hanziSeen(id,null,[{questionId:old,timestamp}]),true);
    const history=migrateHanziHistory([{id:'h',questionId:old,timestamp}]);
    assert.equal(history[0].hanziLegacyQuestionId,old);
    assert.equal(hanziSeen(id,null,normalizeProgress({history}).history),true);
    assert.equal(hanziSeen(id,null,[{questionId:id,bankRevision:HANZI_REVISION}]),false);
    const events=[{kind:'intro',id:'correct',at,questionId:id},{kind:'intro',id:'conflict',at:at+1,questionId:old}];
    assert.equal(hanziSeen(id,null,[],null,null,events),true);
    assert.equal(hanziSeen(id,null,[],null,null,[],replayEvents(events).cards[id]),true);
    assert.equal(hanziSeen(id,null,[],null,null,[],replayEvents(events.slice(0,1)).cards[id]),false);
  }
  assert.equal(hanziSeen('CQL-HANZI-46',new Set(['CQL-HANZI-46']),[]),true);
  assert.equal(hanziSeen('CQL-HANZI-46',new Set(['CQL-HANZI-46']),[{questionId:'CQL-HANZI-46',bankRevision:HANZI_REVISION}]),false);
});
