import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {trialQuestionFingerprint,trialFingerprints,matchTrialFingerprints,filterTrialProgress} from './privateBankTrialProgress.js';
globalThis.crypto??=webcrypto;
const question=(n,answer=0)=>({id:'PRV-alpha-Q'+n,type:'single',question:'题目'+n,options:['甲','乙'],rawAnswer:[answer],explanation:'解析'});
test('固定试用 ID 相同但正文或答案变更时不迁移记录',async()=>{
  const rows=[question(1),question(2),question(3),question(4)];
  const hashes=await trialFingerprints(rows);
  const full=new Map([[rows[0].id,{...rows[0],explanation:'修改解析'}],[rows[1].id,question(2,1)],[rows[2].id,{...rows[2],question:'更换题目'}]]);
  const matched=await matchTrialFingerprints(full,hashes);
  assert.deepEqual(matched,[rows[0].id]);
  assert.deepEqual(filterTrialProgress({brushed:rows.map(q=>q.id),wrong:[rows[0].id,rows[1].id]},matched),{brushed:[rows[0].id],wrong:[rows[0].id]});
});
test('试用指纹最多30题，只有稳定的哈希，不包含题目文本',async()=>{
  const rows=Array.from({length:35},(_,i)=>question(i+1));
  const hashes=await trialFingerprints(rows);
  assert.equal(Object.keys(hashes).length,30);
  assert.ok(Object.values(hashes).every(h=>/^[a-f0-9]{64}$/.test(h)));
  assert.equal(await trialQuestionFingerprint(rows[0]),hashes[rows[0].id]);
  assert.equal((await matchTrialFingerprints(new Map(rows.map(q=>[q.id,q])),hashes)).length,30);
});
