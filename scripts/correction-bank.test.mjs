import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCorrection,locate,bankPath,serializeBank} from './correction-bank.mjs';
const base={id:'12345678-1234-1234-1234-123456789abc',stem:'题干',original:'旧解析',proposed:'新解析',contributor:'学习者'};
const cases=[
 ['innovation','L1-2',{'1':[{id:'L1-2',question:'题干',explanation:'旧解析',rawAnswer:[0]}]}],
 ['maogai','MG-1',[{题目ID:'MG-1',题干:'题干',解析:'旧解析',正确答案:'A'}]],
 ['hgdmy-maogai','HGD-MG-1',{questions:[{stem:'题干',analysis:'旧解析',answer:0}]}],
 ['english-culture','ENG-CUL-17',{questions:[{source_problem_id:17,question:'题干',explanation:'旧解析',answer:'A'}]}],
 ['cultural-relics','RELICS-1',[{question:'题干',explanation:'旧解析',answer:[0]}]],
 ...['sizheng','mayuan','jingang','xigai','xingce','gongtongti'].map(s=>['hgdmy-'+s,'HGD-'+s.toUpperCase()+'-Q2',[{id:'Q2',question:'题干',explanation:'旧解析',answer:[0]}]])
];
for(const [subject,question_id,data] of cases)test(subject+' only changes explanation and attribution',()=>{
 const old=structuredClone(data),r={...base,subject,question_id};
 assert.equal(applyCorrection(data,r),'旧解析');
 const {q,field}=locate(data,subject,question_id);
 assert.equal(q[field],'新解析');assert.equal(q.explanationCorrection.contributor,'学习者');
 assert.throws(()=>applyCorrection(data,r),/stale/);
 q[field]='旧解析';delete q.explanationCorrection;assert.deepEqual(data,old);
});
test('rejects unknown or ambiguous IDs and path injection',()=>{
 assert.throws(()=>bankPath('../../README'));
 assert.throws(()=>bankPath('cql-xingce-2026-spring'),/unknown subject/);
 assert.throws(()=>locate([{id:'Q2'},{id:'Q2'}],'hgdmy-mayuan','HGD-MAYUAN-Q2'),/ambiguous/);
 assert.equal(serializeBank([{a:1}],'[{"a":1}]'),'[{"a":1}]');
});

test('增量题目勘误只修改增量解析，保留原题和贡献者',()=>{
 const id='SUP-innovation-'+'a'.repeat(32)+'-Q1';
 const data=[{id,question:'题干',explanation:'旧解析',rawAnswer:[0],contribution:{id:'a'.repeat(32),contributor:'原贡献者'}}];
 const r={...base,subject:'innovation',question_id:id};
 assert.equal(applyCorrection(data,r),'旧解析');
 assert.equal(data[0].explanation,'新解析');assert.equal(data[0].contribution.contributor,'原贡献者');
 assert.equal(data[0].id,id);assert.deepEqual(data[0].rawAnswer,[0]);
});
