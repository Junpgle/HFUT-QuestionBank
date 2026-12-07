import test from 'node:test';
import assert from 'node:assert/strict';
import {matchPrivateBankQuestionIds,privateBankQuestionIdentity} from './privateBankQuestionIdentity.js';

const q=(id,overrides={})=>({
  id,type:'single',question:'  中国   特色社会主义  ',options:['A. 选项甲','B. 选项乙'],rawAnswer:[0],category:'第一章',explanation:'旧解析',
  ...overrides
});

test('题目重排、章节变化和解析修改后仍匹配原题 ID',()=>{
  const old=[q('PRV-bank-Q1'),q('PRV-bank-Q2',{question:'另一道题'})];
  const incoming=[
    q('temporary-1',{question:'另一道题',category:'第二章',explanation:'新解析'}),
    q('temporary-2',{category:'新章节',explanation:'更新后的解析'})
  ];
  assert.deepEqual(matchPrivateBankQuestionIds(old,incoming),['PRV-bank-Q2','PRV-bank-Q1']);
});

test('选项顺序改变但正确答案文本不变时仍匹配',()=>{
  const old=[q('PRV-bank-Q1')];
  const incoming=[q('temporary-1',{options:['B. 选项乙','A. 选项甲'],rawAnswer:[1]})];
  assert.deepEqual(matchPrivateBankQuestionIds(old,incoming),['PRV-bank-Q1']);
  assert.equal(privateBankQuestionIdentity(old[0]),privateBankQuestionIdentity(incoming[0]));
});

test('题干、选项或正确答案实质变化时不继承旧 ID',()=>{
  const old=[q('PRV-bank-Q1')];
  assert.deepEqual(matchPrivateBankQuestionIds(old,[
    q('temporary-1',{question:'改写后的题干'}),
    q('temporary-2',{rawAnswer:[1]}),
    q('temporary-3',{options:['A. 新选项','B. 另一个选项']})
  ]),[null,null,null]);
});

test('重复题目按出现次数一对一匹配，不重复分配旧 ID',()=>{
  const old=[q('PRV-bank-Q1'),q('PRV-bank-Q2')];
  assert.deepEqual(matchPrivateBankQuestionIds(old,[q('new-1'),q('new-2'),q('new-3')]),[
    'PRV-bank-Q1','PRV-bank-Q2',null
  ]);
});
