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
test('v6 使用独立映射表，答案变化仍按原规则识别',async()=>{
  const old={...question,type:'single',question:'v6测试题干',options:['甲','乙'],rawAnswer:[0],category:'导论',explanation:'解析'};
  const incoming={...old,id:'',question:'v6测试题干'};
  const result=await matchBankImport([old],[incoming],bank,6);
  assert.equal(result[0].previousId,old.id);
  assert.equal(result[0].answerChanged,false);
  const changed=await matchBankImport([old],[{...incoming,rawAnswer:[1]}],bank,6);
  assert.equal(changed[0].previousId,old.id);
  assert.equal(changed[0].answerChanged,true);
});
test('其他题库、其他版本及未命中的选项变体不改变常规匹配行为',async()=>{
  const row={...question,type:'single',options:['甲','乙']};
  const incoming=[{...row,options:['甲','丙']}];
  for(const [id,version] of [[bank,4],[bank,7],['other',5],['other',6]]){
    assert.deepEqual(await matchBankImport([row],incoming,id,version),matchPrivateBankQuestions([row],incoming));
  }
});
