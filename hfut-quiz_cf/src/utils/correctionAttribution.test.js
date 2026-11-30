import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultCorrectionName,correctionAttribution} from './correctionAttribution.js';
test('defaults to registered name and permits editing',()=>{
 assert.equal(defaultCorrectionName({username:'测试同学',email:'private@example.com'}),'测试同学');
 assert.equal(defaultCorrectionName(null),'');
 assert.deepEqual(correctionAttribution(' 新昵称 ',false),{contributor:'新昵称',error:''});
});
test('anonymous submission never includes the entered or registered nickname',()=>{
 for(const name of ['测试同学','other@example.com','', '123456789']){
  assert.deepEqual(correctionAttribution(name,true),{contributor:'',error:''});
 }
 assert.equal(correctionAttribution('测试同学',false).contributor,'测试同学');
});
test('invalid named attribution does not silently become anonymous',()=>{
 for(const name of ['', '   ', 'a@example.com','123456789','x'.repeat(25)]){
  assert.ok(correctionAttribution(name,false).error);
 }
});
