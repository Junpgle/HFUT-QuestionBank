import {innovationReviewNotes} from '../data/innovationReviewNotes.js';
import {innovationReviewStatus,withInnovationReview} from './innovationReview.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as XLSX from 'xlsx';
import {LECTURES} from '../config/quizConfig.js';
import {parseExcelData,parseOldFormatData} from '../maogaiParser.js';
test('all eight actual innovation workbooks load with keyword coverage',()=>{
 let total=0;
 for(const lecture of LECTURES){
  const path=new URL('../../../questions/'+lecture.file,import.meta.url);
  const workbook=XLSX.read(readFileSync(path),{type:'buffer'});
  const rows=XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{header:1});
  const qs=(lecture.id===99?parseOldFormatData:parseExcelData)(rows,lecture.id,lecture.name);
  assert.ok(qs.length>0,lecture.file);
  for(const q of qs){
   assert.ok(q.memoryKeywords?.length,q.id);
   const fields=[q.question,q.explanation,...(q.type==='judgment'?[]:q.rawAnswer.map(i=>String(q.options[i]??'')))];
   for(const k of q.memoryKeywords)assert.ok(fields.some(f=>String(f).includes(k)),q.id+': '+k);
  }
  total+=qs.length;
  console.log(lecture.name+': '+qs.length+' questions with keywords');
 }
 console.log('Innovation total: '+total);
});

test('historical explanation notes match the actual workbook question identities',()=>{
 const questions=new Map();
 for(const lecture of LECTURES.filter(l=>l.id!==99)){
  const workbook=XLSX.read(readFileSync(new URL('../../../questions/'+lecture.file,import.meta.url)),{type:'buffer'});
  const rows=XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{header:1});
  for(const q of parseExcelData(rows,lecture.id,lecture.name))questions.set(q.id,q);
 }
 const issues=[];
 for(const [id,entry] of Object.entries(innovationReviewNotes)){
  const q=questions.get(id);assert.ok(q,'unknown question ID '+id);
  const status=innovationReviewStatus(q);
  if(status==='review'){console.log('Manual review:',id);continue;}
  if(status!=='matched'){issues.push(id+': '+status);continue;}
  assert.ok(q.explanation.includes(entry.note),id);
  assert.equal(withInnovationReview(q).explanation,q.explanation,'idempotent '+id);
 }
 console.log('Historical notes requiring reconciliation:',issues);
 assert.deepEqual(issues,[],'Historical answer/stem discrepancies: review before closing public contribution channels');
});


test('innovation JSON preserves the original workbook question identities and answers', async () => {
 const {parseInnovationJson}=await import('./innovationBank.js');
 const bank=parseInnovationJson(JSON.parse(readFileSync(new URL('../../public/innovation.json',import.meta.url),'utf8')));
 const fields=['id','type','question','options','rawAnswer','category','lectureId'];
 const identity=q=>Object.fromEntries(fields.map(field=>[field,q[field]]));
 let total=0;
 for(const lecture of LECTURES){
  const workbook=XLSX.read(readFileSync(new URL('../../../questions/'+lecture.file,import.meta.url)),{type:'buffer'});
  const rows=XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{header:1});
  const original=(lecture.id===99?parseOldFormatData:parseExcelData)(rows,lecture.id,lecture.name);
  const migrated=bank[lecture.id];
  assert.deepEqual(migrated.map(identity),original.map(identity),lecture.name);
  for(const q of migrated){
   assert.ok(q.explanation.trim() && q.explanation!=='暂无解析',q.id);
   assert.ok(q.memoryKeywords?.length,q.id);
  }
  total+=migrated.length;
 }
 assert.equal(total,1568);
});
