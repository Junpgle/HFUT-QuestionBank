import {SUBJECTS} from '../hfut-quiz_cf/src/config/quizConfig.js';
import {parseInnovationJson} from '../hfut-quiz_cf/src/utils/innovationBank.js';
import {parseMaogaiJson,parseHgdmyMaogaiJson,parseEnglishCultureJson} from '../hfut-quiz_cf/src/maogaiParser.js';
import {parseCulturalRelicsJson} from '../hfut-quiz_cf/src/utils/culturalRelics.js';
import {parseMicrofilmBank} from '../hfut-quiz_cf/src/utils/microfilmBank.js';
import {parseCourseQuizBank} from '../hfut-quiz_cf/src/utils/courseQuizBanks.js';
import {parseSmartAcademyBank} from '../hfut-quiz_cf/src/utils/smartAcademyBanks.js';
import {parseCommunityBank} from '../hfut-quiz_cf/src/utils/communityBanks.js';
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

test('逐个在架题库用真实数据验证增量规划与合并',()=>{
 const legacyParsers={innovation:parseInnovationJson,maogai:parseMaogaiJson,'hgdmy-maogai':parseHgdmyMaogaiJson,'english-culture':parseEnglishCultureJson,'cultural-relics':parseCulturalRelicsJson};
 for(const subject of SUBJECTS){
  const data=JSON.parse(readFileSync(new URL('../hfut-quiz_cf/public/'+subject.file,import.meta.url),'utf8'));
  const parser=subject.communityBank?parseCommunityBank:subject.microfilmBank?parseMicrofilmBank:subject.courseQuizBank?parseCourseQuizBank:subject.smartAcademySlug?parseSmartAcademyBank:legacyParsers[subject.id];
  assert.equal(typeof parser,'function',subject.id);
  const bank=parser(data,subject),before=Object.values(bank).flat().map(q=>q.id);
  assert.ok(before.length>0,subject.id);
  const oldMeta=subject.supplement||null;
  const oldRows=oldMeta?JSON.parse(readFileSync(new URL('../hfut-quiz_cf/public/'+oldMeta.file,import.meta.url),'utf8')):[];
  const plan=planSupplement('f'.repeat(32),{...form,targetSubject:subject.id,questions:[{...q,question:'仅用于测试的合成题干-9e18d7c6'}]},subject,bank,oldRows,oldMeta);
  assert.equal(plan.added,1,subject.id);
  const merged=mergeSupplementRows(bank,plan.rows,withBankSupplements({...subject,lectures:subject.lectures||subject.chapters},[plan.metadata]));
  assert.deepEqual(Object.values(stripSupplementRows(merged)).flat().map(q=>q.id),before,subject.id);
  assert.ok(completeSupplements(merged,withBankSupplements(subject,[plan.metadata])),subject.id);
 }
});
