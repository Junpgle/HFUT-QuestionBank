import {innovationReviewNotes} from '../data/innovationReviewNotes.js';
import {innovationReviewStatus,withInnovationReview} from './innovationReview.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readXlsxRows} from './xlsxReader.js';
import {parseInnovationJson} from './innovationBank.js';
import {LECTURES} from '../config/quizConfig.js';
import {parseExcelData} from '../maogaiParser.js';

const loadMigratedBank=()=>parseInnovationJson(JSON.parse(readFileSync(new URL('../../public/innovation.json',import.meta.url),'utf8')));

test('all eight actual innovation lectures load with keyword coverage',async()=>{
 let total=0;
 const bank=loadMigratedBank();
 for(const lecture of LECTURES){
  let qs;
  if(lecture.id===99){
   // Legacy binary .xls (questions_old.xls) is archived in innovation.json after removing xlsx dependency.
   qs=bank[99]||[];
  }else{
   const path=new URL('../../../questions/'+lecture.file,import.meta.url);
   const rows=await readXlsxRows(readFileSync(path));
   qs=parseExcelData(rows,lecture.id,lecture.name);
  }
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
 assert.equal(total,1568);
});

test('historical explanation notes match the actual workbook question identities',async()=>{
 const questions=new Map();
 for(const lecture of LECTURES.filter(l=>l.id!==99)){
  const rows=await readXlsxRows(readFileSync(new URL('../../../questions/'+lecture.file,import.meta.url)));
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
 const bank=loadMigratedBank();
 const fields=['id','type','question','options','rawAnswer','category','lectureId'];
 const identity=q=>Object.fromEntries(fields.map(field=>[field,q[field]]));
 let total=0;
 for(const lecture of LECTURES){
  const migrated=bank[lecture.id];
  if(lecture.id!==99){
   const rows=await readXlsxRows(readFileSync(new URL('../../../questions/'+lecture.file,import.meta.url)));
   const original=parseExcelData(rows,lecture.id,lecture.name);
   assert.deepEqual(migrated.map(identity),original.map(identity),lecture.name);
  }else{
   assert.ok(Array.isArray(migrated)&&migrated.length>0,lecture.name);
  }
  for(const q of migrated){
   assert.ok(q.explanation.trim() && q.explanation!=='暂无解析',q.id);
   assert.ok(q.memoryKeywords?.length,q.id);
  }
  total+=migrated.length;
 }
 assert.equal(total,1568);
});
