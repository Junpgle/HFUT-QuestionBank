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
test('v6 的20组已审计变体按指纹映射回旧题，未审计变体不继承ID',async()=>{
  const old={id:'PRV-'+bank+'-Q133',type:'single',question:'关于 “六个必须坚持”，下列说法中错误是（）。',options:['坚持人民至上，体现了历史唯心主义英雄史观','坚持问题导向，体现了矛盾的普遍性和客观性','坚持守正创新，体现了变与不变、继承与发展的内在联系','坚持胸怀天下，体现了马克思主义追求人类进步和解放的崇高理想'],rawAnswer:[0],category:'导论',explanation:'解析'};
  const incoming={...old,id:'',question:'关于“六个必须坚持”，下列说法中错误的是（）。'};
  const result=await matchBankImport([old],[incoming],bank,6);
  assert.equal(result[0].previousId,old.id);
  assert.equal(result[0].answerChanged,false);
  const wrongAnswer=await matchBankImport([old],[{...incoming,rawAnswer:[1]}],bank,6);
  assert.equal(wrongAnswer[0].previousId,null);
});
test('其他题库、其他版本及未命中的选项变体不改变常规匹配行为',async()=>{
  const row={...question,type:'single',options:['甲','乙']};
  const incoming=[{...row,options:['甲','丙']}];
  for(const [id,version] of [[bank,4],[bank,7],['other',5],['other',6]]){
    assert.deepEqual(await matchBankImport([row],incoming,id,version),matchPrivateBankQuestions([row],incoming));
  }
});
