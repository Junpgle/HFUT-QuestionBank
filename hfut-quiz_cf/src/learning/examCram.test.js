import test from 'node:test';
import assert from 'node:assert/strict';
import {publicExamWindow,examAttempts,nextCramQuestion,summarizeCram} from './examCram.js';

const time=s=>Date.parse(s+'+08:00');
test('public availability uses Beijing calendar boundaries and subject scopes',()=>{
  assert.equal(publicExamWindow('any',time('2026-12-03T23:59:59')),null);
  assert.equal(publicExamWindow('any',time('2026-12-04T00:00:00')).date,'2026-12-05');
  assert.ok(publicExamWindow('any',time('2026-12-05T23:59:59')));
  assert.equal(publicExamWindow('any',time('2026-12-06T00:00:00')),null);
  const exams=[{date:'2026-12-05',subjects:['course']}];
  assert.equal(publicExamWindow('other',time('2026-12-04T12:00:00'),exams),null);
  assert.ok(publicExamWindow('course',time('2026-12-04T12:00:00'),exams));
});
test('wrong answers receive retries without starving unseen questions',()=>{
  const ids=Array.from({length:20},(_,i)=>String(i)),attempts=[];
  const wrongIds=new Set(['9']);
  assert.equal(nextCramQuestion(ids,attempts,{wrongIds}),'9');
  for(let i=0;i<100;i++){
    const id=nextCramQuestion(ids,attempts,{wrongIds});
    assert.ok(ids.includes(id));
    assert.ok(!attempts.slice(-3).some(a=>a.questionId===id));
    attempts.push({questionId:id,isCorrect:id!=='9'});
  }
  const summary=summarizeCram(ids,attempts);
  assert.equal(summary.covered,20);
  assert.ok(summary.round>1);
  assert.ok(summary.stats.get('9').count>summary.stats.get('8').count);
});
test('empty and tiny banks never deadlock',()=>{
  assert.equal(nextCramQuestion([],[]),null);
  for(const ids of [['a'],['a','b'],['a','b','c']]){
    const attempts=[];
    for(let i=0;i<30;i++){
      const id=nextCramQuestion(ids,attempts);
      assert.ok(ids.includes(id));
      if(ids.length>1&&i)assert.notEqual(id,attempts.at(-1).questionId);
      attempts.push({questionId:id,isCorrect:true});
    }
    assert.equal(summarizeCram(ids,attempts).covered,ids.length);
  }
});
test('history isolates exam sessions and deduplicates across devices, including ongoing sessions after midnight',()=>{
  const base={id:'1',source:'exam-cram',exam:'2026-12-05',questionId:'q',timestamp:'2026-12-04T00:00:00+08:00',isCorrect:true};
  const history=[base,{...base},{...base,id:'2',source:'quiz'},{...base,id:'3',exam:'2026-12-06'},{...base,id:'4',timestamp:'2026-12-06T00:01:00+08:00'}];
  assert.deepEqual(examAttempts(history,'2026-12-05',new Set(['q'])).map(x=>x.id),['1','4']);
});
