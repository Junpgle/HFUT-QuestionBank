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
      assert.equal(bank[1].length,228);
      assert.equal(new Set(bank[1].map(q=>q.id)).size,228);
      assert.equal(bank[1].filter(q=>q.masteryEligible===false).length,0);
      assert.equal(NON_MASTERY_QUESTION_IDS.size,0);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-46').rawAnswer,[1]);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-16').rawAnswer,[3]);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-99').rawAnswer,[1]);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-142').rawAnswer,[0,1,2,3,4]);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-140').rawAnswer,[0,2,3]);
      assert.deepEqual(bank[1].find(q=>q.id==='CQL-HANZI-212').rawAnswer,[0]);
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
