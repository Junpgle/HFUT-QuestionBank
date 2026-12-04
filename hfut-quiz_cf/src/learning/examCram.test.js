import test from 'node:test';
import assert from 'node:assert/strict';
import {publicExamWindow,examAttempts,nextCramQuestion,summarizeCram} from './examCram.js';
import {eligibleLearningQuestions} from './session.js';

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

test('infinite cram shares learning scope and skipped types and IDs',()=>{
  const bank=[{id:'a',type:'single',category:'one'},{id:'b',type:'multiple',category:'one'},{id:'c',type:'single',category:'one'},{id:'d',type:'single',category:'two'},{id:'e',type:'judgment',category:'one'}];
  const exclusions={types:['multiple'],ids:['c']};
  const eligible=eligibleLearningQuestions(bank,'one',exclusions).map(q=>q.id);
  assert.deepEqual(eligible,['a','e']);
  assert.deepEqual(eligibleLearningQuestions(bank,'all',exclusions).map(q=>q.id),['a','d','e']);
  const attempts=[];
  for(let i=0;i<30;i++){
    const id=nextCramQuestion(eligible,attempts);
    assert.ok(eligible.includes(id));
    attempts.push({questionId:id,isCorrect:i%2===0});
  }
  const afterSkip=eligibleLearningQuestions(bank,'one',{...exclusions,ids:[...exclusions.ids,'a']}).map(q=>q.id);
  assert.deepEqual(afterSkip,['e']);
  assert.equal(nextCramQuestion(afterSkip,attempts.filter(a=>afterSkip.includes(a.questionId))),'e');
  assert.equal(nextCramQuestion([],[]),null);
});


test('per-question streak deduplicates history acknowledgements and resets only on its own failure',()=>{
  const exam='2026-12-05',ids=new Set(['a','b']);
  const entry=(id,questionId,isCorrect,second)=>({id,questionId,isCorrect,source:'exam-cram',exam,timestamp:new Date(Date.parse('2026-12-05T00:00:00Z')+second*1000).toISOString()});
  const first=entry('1','a',true,1),other=entry('2','b',false,2),second=entry('3','a',true,3),failure=entry('4','a',false,4);
  const local=[first,other,second],cloud=[first,second];
  assert.equal(summarizeCram([...ids],examAttempts([...local,...cloud],exam,ids)).stats.get('a').streak,2);
  assert.equal(summarizeCram([...ids],examAttempts(local,exam,ids)).stats.get('a').streak,2);
  assert.equal(summarizeCram([...ids],examAttempts([...local,failure],exam,ids)).stats.get('a').streak,0);
});
