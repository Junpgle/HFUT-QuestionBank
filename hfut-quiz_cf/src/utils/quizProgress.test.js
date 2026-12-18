import test from 'node:test';
import assert from 'node:assert/strict';
import {quizProgress} from './quizProgress.js';
const pairs=[{privateId:'p',publicId:'f'}];
const read=()=>({brushedIds:new Set(['old']),memorizedIds:new Set(),aliases:[{fromId:'old',toId:'p'}],pairs:[]});
test('等待映射后先迁移旧题再关联免费题，不修改原记录',async()=>{
  const state=read();
  let finish;
  const task=quizProgress(()=>state,new Promise(resolve=>{finish=resolve;}));
  state.memorizedIds.add('f');
  finish({pairs});
  const result=await task;
  assert.deepEqual([...result.brushedIds],['old','p','f']);
  assert.deepEqual([...result.memorizedIds],['f','p']);
  assert.deepEqual([...state.brushedIds],['old']);
});
test('已缓存的免费版作答可排除私有题，背题独立',async()=>{
  const result=await quizProgress(()=>({...read(),brushedIds:['f'],pairs}));
  assert.ok(result.brushedIds.has('p'));
  assert.equal(result.memorizedIds.size,0);
});
test('超时与断网保留旧题迁移并提示同步不完整',async()=>{
  for(const task of [()=>new Promise(()=>{}),()=>Promise.reject(Error())]){
    const result=await quizProgress(read,task(),5);
    assert.ok(result.incomplete&&result.brushedIds.has('p'));
  }
});
