import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCorrection,locate,bankPath,serializeBank} from './correction-bank.mjs';
const base={id:'12345678-1234-1234-1234-123456789abc',stem:'题干',original:'旧解析',proposed:'新解析',contributor:'学习者'};
const cases=[
 ['innovation','L1-2',{'1':[{id:'L1-2',question:'题干',explanation:'旧解析',rawAnswer:[0]}]}],
 ['maogai','MG-1',[{题目ID:'MG-1',题干:'题干',解析:'旧解析',正确答案:'A'}]],
 ['hgdmy-maogai','HGD-MG-1',{questions:[{id:'HGD-MG-1',stem:'题干',analysis:'旧解析',answer:0}]}],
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

import {encodeCorrection} from '../hfut-quiz_cf/src/utils/correctionContract.js';
const typed=(kind,baseline,changes,subject='cql-hanzi',question_id='CQL-HANZI-22')=>({...base,subject,question_id,proposed:encodeCorrection({kind,baseline,changes})});
test('answer-only changes actual grading, keeps explanation and original source evidence',()=>{
 const q={id:'CQL-HANZI-22',type:'single',question:'题干',options:['甲','乙','丙','丁'],rawAnswer:[0],explanation:'旧解析',masteryEligible:false,sourceAnswer:'A'};
 const snapshot={type:'single',options:q.options,answer:[0]};
 const r=typed('answer',snapshot,{answer:[3]});
 applyCorrection([q],r);
 assert.deepEqual(q.rawAnswer,[3]);assert.equal(q.explanation,'旧解析');assert.equal(q.masteryEligible,false);assert.equal(q.sourceAnswer,'A');assert.equal(q.explanationCorrection.kind,'answer');
 assert.throws(()=>applyCorrection([q],r),/stale/);
});
test('both and question correction are field-scoped and reject reordered baseline',()=>{
 const q={id:'CQL-HANZI-22',type:'multiple',question:'题干',options:['甲','乙','丙'],rawAnswer:[0],explanation:'旧解析'};
 const b={type:'multiple',options:['甲','乙','丙'],answer:[0]};
 assert.throws(()=>applyCorrection([q],typed('answer',{...b,options:['乙','甲','丙']},{answer:[1]})),/stale/);
 applyCorrection([q],typed('both',b,{answer:[1,2],explanation:'新解析'}));assert.deepEqual(q.rawAnswer,[1,2]);assert.equal(q.explanation,'新解析');
 const r={...typed('question',{...b,answer:[1,2]},{stem:'新题干',options:['甲改','乙','丙']}),original:'新解析'};
 applyCorrection([q],r);assert.equal(q.question,'新题干');assert.equal(q.options[0],'甲改');assert.deepEqual(q.rawAnswer,[1,2]);
});
test('legacy source answer representations are preserved',()=>{
 for(const [subject,id,q,baseline,expected] of [
  ['maogai','MG-1',{题目ID:'MG-1',题干:'题干',解析:'旧解析',题型名称:'判断',正确答案:'A'},{type:'judgment',options:['正确','错误'],answer:[1]},'B'],
  ['hgdmy-maogai','HGD-MG-1',{type:'judge',stem:'题干',analysis:'旧解析',answer:false},{type:'judgment',options:['正确','错误'],answer:[1]},true],
  ['hgdmy-sizheng','HGD-SIZHENG-Q2',{id:'Q2',type:'judge',question:'题干',explanation:'旧解析',answer:1},{type:'judgment',options:['正确','错误'],answer:[1]},0],
  ['cultural-relics','RELICS-1',{type:'judgment',question:'题干',explanation:'旧解析',answer:false},{type:'judgment',options:['正确','错误'],answer:[1]},true],
  ['english-culture','ENG-CUL-17',{source_problem_id:17,type:'judgment',question:'题干',explanation:'旧解析',answer:'错误'},{type:'judgment',options:['正确','错误'],answer:[1]},'正确']
 ]){
  applyCorrection([q],typed('answer',baseline,{answer:[0]},subject,id));
  assert.equal(subject==='maogai'?q['正确答案']:q.answer,expected);
 }
});
test('reference answer corrections use text and preserve the source encoding',()=>{
 const q={id:'Q2',type:'blank',question:'题干',explanation:'旧解析',answer:'旧答案'};
 applyCorrection([q],typed('answer',{type:'fill',options:['旧答案'],answer:[0]},{answer:'新答案'},'hgdmy-sizheng','HGD-SIZHENG-Q2'));
 assert.equal(q.answer,'新答案');assert.equal(q.explanation,'旧解析');
});
test('legacy explanation corrections reject unsafe contributor strings',()=>{
 const q={id:'Q2',type:'blank',question:'题干',explanation:'旧解析',answer:'旧答案'};
 assert.throws(()=>applyCorrection([q],{id:'00000000-0000-4000-8000-000000000001',subject:'hgdmy-sizheng',question_id:'HGD-SIZHENG-Q2',stem:'题干',original:'旧解析',proposed:'新解析',contributor:'@evil\nmention'}),/invalid correction/);
});
