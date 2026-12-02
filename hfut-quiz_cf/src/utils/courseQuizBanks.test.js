import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COURSE_QUIZ_BANKS,parseCourseQuizBank} from './courseQuizBanks.js';
import {getQuestionSubjectId} from './questionId.js';
import {correctionIds} from '../../../hfut-backend/src/question-corrections.js';
import {NON_MASTERY_QUESTION_IDS} from './mastery.js';
import {locate} from '../../../scripts/correction-bank.mjs';

test('刷题小站三份在架题库结构、题量、ID 和勘误定位',()=>{
  assert.ok(!COURSE_QUIZ_BANKS.some(s=>s.id==='cql-xingce-2026-spring'));
  assert.equal(getQuestionSubjectId('CQL-XINGCE-2026-SPRING-1'),'cql-xingce-2026-spring');
  assert.equal(correctionIds['cql-xingce-2026-spring'],undefined);
  let total=0,explained=0;
  for(const subject of COURSE_QUIZ_BANKS){
    const raw=JSON.parse(readFileSync(new URL('../../public/'+subject.file,import.meta.url),'utf8'));
    const bank=parseCourseQuizBank(raw,subject);
    if(subject.id==='cql-hanzi'){
      const disputed=bank[1].filter(q=>q.masteryEligible===false);
      assert.equal(disputed.length,34);
      assert.equal(bank[1].length,262);
      assert.ok([119,122,140,167,266].every(id=>disputed.some(q=>q.id==='CQL-HANZI-'+id)));
      assert.ok(Array.from({length:10},(_,i)=>257+i).every(id=>bank[1].some(q=>q.id==='CQL-HANZI-'+id)));
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-16').rawAnswer,[0]);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-266').rawAnswer,[0,1,3,4]);
      assert.ok([62,91,103,108].every(id=>!bank[1].some(q=>q.id==='CQL-HANZI-'+id)));
      assert.ok([99,255,256].every(id=>bank[1].some(q=>q.id==='CQL-HANZI-'+id)));
      assert.equal(bank[1].find(q=>q.id==='CQL-HANZI-99').masteryEligible,false);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-256').rawAnswer,[0,1,3,4]);
      assert.deepEqual(disputed.map(q=>q.id).sort(),[...NON_MASTERY_QUESTION_IDS].sort());
      assert.ok(disputed.every(q=>q.explanation.includes('【学习通重复题答案对照｜不计掌握度】')));
    }
    assert.equal(bank[1].length,subject.questionCount);
    total+=bank[1].length;
    for(const q of bank[1]){
      assert.equal(getQuestionSubjectId(q.id),subject.id);
      assert.ok(correctionIds[subject.id].test(q.id));
      assert.equal(locate(raw,subject.id,q.id).q.question,q.question);
      if(q.explanation!=='暂无解析')explained++;
    }
  }
  const expectedTotal=COURSE_QUIZ_BANKS.reduce((sum,subject)=>sum+subject.questionCount,0);
  assert.equal(total,expectedTotal);
  assert.equal(explained,expectedTotal);
});
