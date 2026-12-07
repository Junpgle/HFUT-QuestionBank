import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {trialQuestionFingerprint,trialFingerprints,matchTrialFingerprints,filterTrialProgress,readPrivateBankTrialProgress,writePrivateBankTrialProgress,emptyPrivateBankTrialProgress} from './privateBankTrialProgress.js';
globalThis.crypto??=webcrypto;
const question=(n,answer=0)=>({id:'PRV-alpha-Q'+n,type:'single',question:'题目'+n,options:['甲','乙'],rawAnswer:[answer],explanation:'解析'});
test('固定试用 ID 相同但正文或答案变更时不迁移记录',async()=>{
  const rows=[question(1),question(2),question(3),question(4)];
  const hashes=await trialFingerprints(rows);
  const full=new Map([[rows[0].id,{...rows[0],explanation:'修改解析'}],[rows[1].id,question(2,1)],[rows[2].id,{...rows[2],question:'更换题目'}]]);
  const matched=await matchTrialFingerprints(full,hashes);
  assert.deepEqual(matched,[rows[0].id]);
  assert.deepEqual(filterTrialProgress({
    brushed:rows.map(q=>q.id),wrong:[rows[0].id,rows[1].id],
    favorites:[rows[0].id,rows[2].id],mastered:[rows[0].id],memorized:[rows[0].id,rows[3].id],
    correctStreaks:{[rows[0].id]:2,[rows[1].id]:3}
  },matched),{
    brushed:[rows[0].id],wrong:[rows[0].id],favorites:[rows[0].id],mastered:[rows[0].id],
    memorized:[rows[0].id],correctStreaks:{[rows[0].id]:2},history:[]
  });
});
test('试用指纹最多30题，只有稳定的哈希，不包含题目文本',async()=>{
  const rows=Array.from({length:35},(_,i)=>question(i+1));
  const hashes=await trialFingerprints(rows);
  assert.equal(Object.keys(hashes).length,30);
  assert.ok(Object.values(hashes).every(h=>/^[a-f0-9]{64}$/.test(h)));
  assert.equal(await trialQuestionFingerprint(rows[0]),hashes[rows[0].id]);
  assert.equal((await matchTrialFingerprints(new Map(rows.map(q=>[q.id,q])),hashes)).length,30);
});

test('试用进度只保存在本机并按题库 ID 隔离',()=>{
  const values=new Map();
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))}});
  const key='qbank-private-trial-progress:alpha:guest';
  values.set(key,JSON.stringify({'PRV-alpha-Q1':'wrong','PRV-other-Q1':'right','invalid':'wrong'}));
  const migrated=readPrivateBankTrialProgress('alpha',null);
  assert.deepEqual(migrated.answers,{'PRV-alpha-Q1':'wrong'});
  assert.deepEqual(migrated.wrong,['PRV-alpha-Q1']);
  const saved=writePrivateBankTrialProgress('alpha',null,{
    ...migrated,
    favorites:['PRV-alpha-Q1','PRV-other-Q1'],
    mastered:['PRV-alpha-Q2'],
    wrong:[],
    history:[{id:'h1',questionId:'PRV-alpha-Q1',action:'answer',isCorrect:false,timestamp:'2026-12-07T00:00:00.000Z',questionTitle:'不应保存的题干'}]
  });
  assert.deepEqual(saved.favorites,['PRV-alpha-Q1']);
  assert.deepEqual(saved.wrong,[]);
  assert.equal(saved.history[0].questionTitle,undefined);
  assert.deepEqual(readPrivateBankTrialProgress('alpha',null),saved);
  assert.deepEqual(readPrivateBankTrialProgress('beta',null),emptyPrivateBankTrialProgress());
  if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;
});
