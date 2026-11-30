import test from 'node:test';
import assert from 'node:assert/strict';
import {isMyBank, readBankChoices, writeBankChoice, filterBanks, getBankTags} from './myBanks.js';
test('历史学习自动显示，主动移除后不受历史恢复影响', () => {
  const bank = {id:'old', brushedCount:2};
  assert.equal(isMyBank(bank), true);
  const removed = writeBankChoice({}, 'old', false);
  assert.equal(isMyBank({...bank, brushedCount:20}, removed), false);
  assert.equal(isMyBank(bank, writeBankChoice(removed, 'old', true)), true);
  assert.equal(isMyBank({id:'new'}, {}), false);
});
test('按账号隔离偏好并容错', () => {
  const storage={getItem:key=>key==='hf_my_banks_v1:1'?'{"a":true,"b":false,"bad":1}':'invalid'};
  assert.deepEqual(readBankChoices(1,storage),{a:true,b:false});
  assert.deepEqual(readBankChoices(2,storage),{});
  assert.deepEqual(readBankChoices(null,storage),{});
});
test('分类、来源和自动解析标签可组合搜索', () => {
  const banks=[{id:'a',name:'毛概',category:'思想政治',tags:['智慧马院'],file:'a.json'},{id:'b',name:'微电影',category:'公共课程',tags:['学习通自测'],file:'b.json'}];
  assert.deepEqual(getBankTags(banks[0],['a.json']),['智慧马院','AI 解析']);
  assert.deepEqual(filterBanks(banks,{category:'思想政治',tag:'AI 解析',query:'毛'},['a.json']),[banks[0]]);
  assert.deepEqual(filterBanks(banks,{tag:'AI 解析',query:'微电影'},['a.json']),[]);
});
