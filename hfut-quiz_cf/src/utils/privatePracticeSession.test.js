import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizePrivatePractice,restorePrivatePractice} from './privatePracticeSession.js';
const subject='private-a';
const raw={subjectId:subject,version:2,mode:'quiz',questions:[{id:'PRV-a-Q1',question:'secret',options:['secret'],category:'secret'}],currentIndex:0,answerResults:{'PRV-a-Q1':'wrong'},selectedByQuestion:{'PRV-a-Q1':[1]},fillInputsByQuestion:{'PRV-a-Q1':['secret']}};
test('私有练习续学只保存索引、结果及数字选项，不保存正文或输入文本',()=>{
 const safe=sanitizePrivatePractice(raw,subject,2);
 assert.deepEqual(safe.questions,[{id:'PRV-a-Q1'}]);
 assert.deepEqual(safe.fillInputsByQuestion,{});
 assert.equal(JSON.stringify(safe).includes('secret'),false);
 const upgraded=sanitizePrivatePractice(raw,subject,3);
 assert.equal(upgraded.version,3);
 assert.deepEqual(upgraded.questions,[{id:'PRV-a-Q1'}]);
 assert.equal(sanitizePrivatePractice({...raw,version:4},subject,3),null);
 assert.equal(sanitizePrivatePractice({...raw,bankVersion:3},subject,3),null);
 assert.equal(sanitizePrivatePractice({...raw,questions:[{id:'PRV-b-Q1'}]},subject,2),null);
 assert.equal(restorePrivatePractice(safe,{questions:[]}),null);
 assert.equal(restorePrivatePractice(safe,{questions:[{id:'PRV-a-Q1',type:'single'}]}).questions[0].type,'single');
});

test('答案修订后续练会话清除旧答案状态，章节失效时取消旧筛选',()=>{
 const saved=sanitizePrivatePractice({
  ...raw,
  version:2,
  bankVersion:2,
  quizConfig:{lectureId:2,count:20,type:'single',filter:'all'}
 },subject,3);
 assert.equal(saved.bankVersion,2);
 const restored=restorePrivatePractice(saved,{
  questions:[
   {id:'PRV-a-Q1',type:'single',answerChangedAtVersion:3}
  ],
  chapters:[{id:1,name:'新章节'}]
 });
 assert.deepEqual(restored.answerResults,{});
 assert.deepEqual(restored.selectedByQuestion,{});
 assert.equal(restored.quizConfig.lectureId,0);
 assert.equal(restored.questions[0].type,'single');
});

test('私有练习配置兼容旧题型并支持多选题型和自定义题量',()=>{
 const legacy=sanitizePrivatePractice({
  ...raw,
  quizConfig:{lectureId:2,count:20,type:'single',filter:'all'}
 },subject,2);
 assert.deepEqual(legacy.quizConfig.type,['single']);
 assert.equal(legacy.quizConfig.count,20);

 const combined=sanitizePrivatePractice({
  ...raw,
  quizConfig:{lectureId:2,count:'custom',customCount:'37',type:['single','fill'],filter:'all'}
 },subject,2);
 assert.deepEqual(combined.quizConfig.type,['single','fill']);
 assert.equal(combined.quizConfig.count,'custom');
 assert.equal(combined.quizConfig.customCount,37);

 const all=sanitizePrivatePractice({
  ...raw,
  quizConfig:{count:'all',type:'all'}
 },subject,2);
 assert.equal(all.quizConfig.count,'all');
 assert.deepEqual(all.quizConfig.type,['single','multiple','judgment','fill','big']);

 const none=sanitizePrivatePractice({
  ...raw,
  quizConfig:{count:20,type:[]}
 },subject,2);
 assert.deepEqual(none.quizConfig.type,[]);
});

test('私有练习续学持久化并恢复累计作答时长 elapsedMs',()=>{
 const saved=sanitizePrivatePractice({
  ...raw,
  elapsedMs:125432.8
 },subject,2);
 assert.equal(saved.elapsedMs,125432);

 const restored=restorePrivatePractice(saved,{
  questions:[{id:'PRV-a-Q1',type:'single'}]
 });
 assert.equal(restored.elapsedMs,125432);

 const clamped=sanitizePrivatePractice({
  ...raw,
  elapsedMs:-99
 },subject,2);
 assert.equal(clamped.elapsedMs,0);
});

test('私有题库背题续练保留历史错题筛选',()=>{
 const session=sanitizePrivatePractice({...raw,mode:'memorize',quizConfig:{filter:'historicalWrong'}},subject,2);
 assert.equal(session.mode,'memorize');
 assert.equal(session.quizConfig.filter,'historicalWrong');
});
