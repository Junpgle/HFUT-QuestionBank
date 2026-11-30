import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COURSE_QUIZ_BANKS,parseCourseQuizBank} from './courseQuizBanks.js';
import {getQuestionSubjectId} from './questionId.js';
import {correctionIds} from '../../../hfut-backend/src/question-corrections.js';
import {locate} from '../../../scripts/correction-bank.mjs';

test('刷题小站四份题库结构、题量、ID 和勘误定位',()=>{
  let total=0,explained=0;
  for(const subject of COURSE_QUIZ_BANKS){
    const raw=JSON.parse(readFileSync(new URL('../../public/'+subject.file,import.meta.url),'utf8'));
    const bank=parseCourseQuizBank(raw,subject);
    assert.equal(bank[1].length,subject.questionCount);
    total+=bank[1].length;
    for(const q of bank[1]){
      assert.equal(getQuestionSubjectId(q.id),subject.id);
      assert.ok(correctionIds[subject.id].test(q.id));
      assert.equal(locate(raw,subject.id,q.id).q.question,q.question);
      if(q.explanation!=='暂无解析')explained++;
    }
  }
  assert.equal(total,2948);
  assert.ok(explained>=42);
});
