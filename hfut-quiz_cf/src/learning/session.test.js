import test from 'node:test';
import assert from 'node:assert/strict';
import {sessionGridIds,gridOrder,readDraft,writeDraft,readExclusions,writeExclusions,clearPrivateSubjectSession,filterLearningQuestions,normalizeLearningFilter} from './session.js';

function withStorage(run){
  const previous=globalThis.localStorage;
  const values=new Map();
  globalThis.localStorage={
    getItem:key=>values.has(key)?values.get(key):null,
    setItem:(key,value)=>values.set(key,String(value)),
    removeItem:key=>values.delete(key),
    _values:values
  };
  try{return run(globalThis.localStorage);}finally{
    if(previous===undefined)delete globalThis.localStorage;
    else globalThis.localStorage=previous;
  }
}

test('private-bank answer drafts are never persisted while exclusion IDs remain resumable',()=>{
  withStorage(storage=>{
    const user={id:7},subject='private-alpha';
    assert.equal(writeDraft(user,subject,{task:{id:'PRV-alpha-Q1'},answer:{text:'private answer'}}),true);
    assert.equal(readDraft(user,subject),null);
    assert.equal(writeExclusions(user,subject,{ids:['PRV-alpha-Q1']}),true);
    assert.deepEqual(readExclusions(user,subject),{types:[],ids:['PRV-alpha-Q1']});
    assert.equal(storage._values.size,1);
  });
});

test('deleting a private subject clears any legacy draft, exclusions and timing samples',()=>{
  withStorage(storage=>{
    const user={id:7},subject='private-alpha';
    storage.setItem('qbank:learning-draft:v1:7:'+subject,'{}');
    storage.setItem('qbank:learning-exclusions:v1:7:'+subject,'{}');
    storage.setItem('qbank:learning-pace:v1:7:'+subject,'{}');
    clearPrivateSubjectSession(user,subject);
    assert.equal(storage._values.size,0);
  });
});

test('今日题号保留原顺序，去重、跳过并追加范围内的当前题',()=>{
  const allowed=new Set(['a','b','c','d','e']);
  const daily=sessionGridIds(allowed,['b','skipped','a'],['a','c','b'],'d');
  assert.deepEqual([...daily],['b','a','c','d']);
  assert.deepEqual([...sessionGridIds(allowed,[],['c','a'],'skipped')],['c','a']);
});

test('切换已学题目时今日编号不变，旧题按学习范围顺序追加',()=>{
  const allowed=new Set(['z','b','c','d','a']);
  const cards={z:{},c:{},a:{},other:{}};
  const daily=sessionGridIds(allowed,[],['c','b'],null);
  assert.deepEqual(gridOrder(allowed,daily,cards,false),{ordered:['c','b'],olderCount:2});
  assert.deepEqual(gridOrder(allowed,daily,cards,true),{ordered:['c','b','z','a'],olderCount:2});
});


test('智能学习题目来源只筛选错题或收藏，不改变全部题目集合',()=>{
  const questions=[{id:'a'},{id:'b'},{id:'c'},{id:'d'}];
  const wrong=new Set(['a','c']);
  const favorites=new Set(['b','c']);
  assert.deepEqual(filterLearningQuestions(questions,'all',wrong,favorites).map(q=>q.id),['a','b','c','d']);
  assert.deepEqual(filterLearningQuestions(questions,'wrong',wrong,favorites).map(q=>q.id),['a','c']);
  assert.deepEqual(filterLearningQuestions(questions,'favorite',wrong,favorites).map(q=>q.id),['b','c']);
  assert.deepEqual(filterLearningQuestions(questions,'wrong',['d'],[]).map(q=>q.id),['d']);
  assert.equal(normalizeLearningFilter('unknown'),'all');
});
