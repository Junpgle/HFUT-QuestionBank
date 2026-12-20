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

test('topic cram sessions accept non-date session keys, advance progress, isolate topics and filter invalid timestamps',()=>{
  const topicA='topic-1766194000000',topicB='topic-1766194000001';
  const ids=['q1','q2','q3'];
  const idSet=new Set(ids);
  const a1={id:'a1',source:'exam-cram',exam:topicA,questionId:'q1',timestamp:'2026-12-20T01:50:00.000Z',isCorrect:true};
  const a2={id:'a2',source:'exam-cram',exam:topicA,questionId:'q2',timestamp:'2026-12-20T01:50:10.000Z',isCorrect:false};
  const otherTopic={id:'b1',source:'exam-cram',exam:topicB,questionId:'q1',timestamp:'2026-12-20T01:50:05.000Z',isCorrect:true};
  const invalidTs={id:'bad',source:'exam-cram',exam:topicA,questionId:'q3',timestamp:'not-a-date',isCorrect:true};
  const attempts=examAttempts([a1,{...a1},a2,otherTopic,invalidTs],topicA,idSet);
  assert.deepEqual(attempts.map(x=>x.id),['a1','a2']);
  const summary=summarizeCram(ids,attempts);
  assert.equal(summary.covered,2);
  assert.equal(summary.stats.get('q1').streak,1);
  assert.equal(summary.stats.get('q2').correct,false);
  assert.equal(nextCramQuestion(ids,attempts),'q3');
});
