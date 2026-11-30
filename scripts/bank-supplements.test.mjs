import test from 'node:test';
import assert from 'node:assert/strict';
import {planSupplement} from './bank-supplements.mjs';
import {mergeSupplementRows,withBankSupplements,completeSupplements,stripSupplementRows} from '../hfut-quiz_cf/src/utils/bankSupplements.js';
import {getQuestionSubjectId} from '../hfut-quiz_cf/src/utils/questionId.js';
import {readFileSync} from 'node:fs';
const id='a'.repeat(32),second='b'.repeat(32);
const subject={id:'innovation',lectures:[{id:1,name:'第一讲'}]};
const old={id:'L1-1',type:'single',question:'旧题',options:['甲','乙'],rawAnswer:[0],category:'第一讲',lectureId:1,explanation:'旧解析'};
const base={1:[old]};
const q={type:'single',question:'新题',options:['甲','乙'],answer:'B',category:'新增章节'};
const form={name:'创新创业',category:'公共课程',sourceType:'个人整理',source:'原创',license:'允许公开',hasRights:true,publishConsent:true,targetSubject:'innovation',questions:[q]};
test('增量题库保留原 ID、章节和原答案，跳过重复与冲突',()=>{
 const original=structuredClone(base);
 const plan=planSupplement(id,{...form,questions:[{...q,question:'旧题',options:['乙','甲'],answer:'B'},{...q,question:'旧题',options:['甲','乙','丙'],answer:'B'},q]},subject,base);
 assert.deepEqual(plan.duplicates,[1]);assert.deepEqual(plan.conflicts,[2]);assert.equal(plan.added,1);
 const next=withBankSupplements(subject,[plan.metadata]);
 const merged=mergeSupplementRows(base,plan.rows,next);
 assert.deepEqual(base,original);assert.deepEqual(merged[1],[old]);
 assert.equal(merged[1000][0].id,'SUP-innovation-'+id+'-Q3');
 assert.equal(getQuestionSubjectId(merged[1000][0].id),'innovation');
 assert.ok(completeSupplements(merged,next));assert.deepEqual(stripSupplementRows(merged),base);
 const another=planSupplement(second,{...form,questions:[q,{...q,question:'再补一题'}]},next,base,plan.rows,plan.metadata);
 assert.equal(another.added,1);assert.deepEqual(another.duplicates,[1]);assert.equal(another.rows[0].id,plan.rows[0].id);assert.equal(another.rows[1].lectureId,1000);
 assert.throws(()=>planSupplement(id,form,next,base,plan.rows,plan.metadata),/already/);
});
test('补充注册表与数据一致，所有题目可加载',()=>{
 const registry=JSON.parse(readFileSync(new URL('../hfut-quiz_cf/src/config/bank-supplements.json',import.meta.url),'utf8'));
 assert.equal(new Set(registry.map(x=>x.subject)).size,registry.length);
 for(const meta of registry){
  const rows=JSON.parse(readFileSync(new URL('../hfut-quiz_cf/public/'+meta.file,import.meta.url),'utf8'));
  assert.equal(rows.length,meta.count);
  assert.equal(new Set(rows.map(q=>q.id)).size,rows.length);
  assert.ok(rows.every(q=>getQuestionSubjectId(q.id)===meta.subject));
  assert.equal(meta.contributions.reduce((n,x)=>n+x.count,0),rows.length);
 }
});
