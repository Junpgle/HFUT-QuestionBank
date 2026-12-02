import test from 'node:test';
import assert from 'node:assert/strict';
import {readStudySnapshot} from './studyHydration.js';

const defaults={app_brushedIds:[],app_history:[],app_custom_notes:{}};
test('actual missing records initialize safely',async()=>{
  assert.deepEqual(await readStudySnapshot(defaults,{readIndexed:async()=>null,readLegacy:()=>null}),defaults);
});
test('preserves populated indexed data and reads legacy without deleting it',async()=>{
  const legacy={app_history:'[{"id":"a"}]'};
  const result=await readStudySnapshot(defaults,{readIndexed:async key=>key==='app_brushedIds'?['q1']:null,readLegacy:key=>legacy[key]??null});
  assert.deepEqual(result.app_brushedIds,['q1']);
  assert.deepEqual(result.app_history,[{id:'a'}]);
  assert.equal(legacy.app_history,'[{"id":"a"}]');
});
test('a transient indexedDB read error aborts the entire hydration',async()=>{
  await assert.rejects(readStudySnapshot(defaults,{readIndexed:async key=>{if(key==='app_history')throw Error('storage unavailable');return ['q1'];},readLegacy:()=>null}),/storage unavailable|Invalid local/);
});
test('malformed legacy or persisted data is not replaced with empty progress',async()=>{
  await assert.rejects(readStudySnapshot(defaults,{readIndexed:async()=>null,readLegacy:()=>'{broken'}));
  await assert.rejects(readStudySnapshot(defaults,{readIndexed:async()=>42,readLegacy:()=>null}),/Invalid local/);
});
