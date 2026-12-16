import test from 'node:test';
import assert from 'node:assert/strict';
import {matchBankImport} from './xigaiImport.js';
import {matchPrivateBankQuestions} from './privateBankQuestionIdentity.js';
const bank='dafd949c69664a0dbeb4ef50f6413f0b';
const question={id:'PRV-'+bank+'-Q77',type:'judgment',question:'测试判断题',options:['正确','错误'],rawAnswer:[0]};
test('习概判断答案反转仍由原流程标记修订，未审核的相似题不继承 ID',async()=>{
  const incoming=[{...question,rawAnswer:[1]},{...question,question:'测试判断题的变体'}];
  const result=await matchBankImport([question],incoming,bank,5);
  assert.equal(result[0].previousId,question.id);
  assert.equal(result[0].answerChanged,true);
  assert.equal(result[1].previousId,null);
});
test('其他题库、其他版本及未命中的选项变体不改变常规匹配行为',async()=>{
  const row={...question,type:'single',options:['甲','乙']};
  const incoming=[{...row,options:['甲','丙']}];
  for(const [id,version] of [[bank,4],[bank,5],[bank,6],['other',5]]){
    assert.deepEqual(await matchBankImport([row],incoming,id,version),matchPrivateBankQuestions([row],incoming));
  }
});
