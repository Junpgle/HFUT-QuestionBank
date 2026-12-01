import test from 'node:test';
import assert from 'node:assert/strict';
import {registeredCommunitySubject,communityQuestionBelongs} from './community-registry.js';
test('仅接受可信注册表登记的社区科目，缓存查询结果',async()=>{
 const id='community-'+'a'.repeat(32),unknown='community-'+'b'.repeat(32),legacy='microfilm',legacyRegistryId='community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9';
 const previous=globalThis.fetch;let calls=0;
 globalThis.fetch=async(url,options)=>{
  calls++;assert.equal(url,'https://raw.githubusercontent.com/Junpgle/HFUT-QuestionBank/main/hfut-quiz_cf/src/config/community-banks.json');
  assert.equal(options.redirect,'error');
  return new Response(JSON.stringify([{id,file:id+'.json'},{id:legacyRegistryId,file:legacyRegistryId+'.json',legacySubjectId:'microfilm',microfilmBank:true}]));
 };
 try{
  assert.equal(await registeredCommunitySubject('../main'),false);
  assert.equal(await registeredCommunitySubject(legacy),false);
  assert.equal(await registeredCommunitySubject(id),true);
  assert.equal(await registeredCommunitySubject(unknown),false);
  assert.equal(calls,1);
  assert.equal(communityQuestionBelongs(legacy,'MICROFILM-1'),true);
  assert.equal(communityQuestionBelongs(id,'COMM-'+'a'.repeat(32)+'-Q1'),true);
  assert.equal(communityQuestionBelongs(unknown,'COMM-'+'a'.repeat(32)+'-Q1'),false);
 }finally{globalThis.fetch=previous;}
});
