import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,sanitize} from './prepare-fork-bank-preview.mjs';
import {prepareCommunityBank} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
const id='0123456789abcdef0123456789abcdef',subject='community-'+id,path='hfut-quiz_cf/public/'+subject+'.json';
const fixture=()=>prepareCommunityBank(id,{name:'测试课程',category:'公共课程',sourceType:'学习通自测',source:'自测',license:'允许分享',contributor:'Tester',hasRights:true,publishConsent:true,questions:[{type:'single',question:'测试题',options:['一','二'],answer:'A'}]});
test('data and ignored tests only',()=>{
  assert.deepEqual(classify([path,'hfut-quiz_cf/src/config/community-banks.json','hfut-quiz_cf/src/utils/bank.test.js']),[subject]);
  for(const p of ['.github/workflows/x.yml','hfut-quiz_cf/vite.config.js','hfut-quiz_cf/package.json','hfut-quiz_cf/public/_worker.js','hfut-quiz_cf/src/main.jsx'])assert.deepEqual(classify([path,p]),[]);
});
test('canonical data and stable IDs',()=>{
  const {metadata,rows}=fixture();
  rows[0].id='COMM-'+id+'-Q9';
  assert.deepEqual(sanitize(subject,metadata,rows).rows,rows);
});
test('reject injected content, metadata and invalid answers',()=>{
  const {metadata,rows}=fixture();
  assert.throws(()=>sanitize(subject,{...metadata,legacySubjectId:'microfilm'},rows));
  assert.throws(()=>sanitize(subject,metadata,[{...rows[0],rawAnswer:[8]}]));
  assert.throws(()=>sanitize(subject,metadata,[{...rows[0],id:'OTHER'}]));
  assert.throws(()=>sanitize(subject,metadata,[{...rows[0],explanation:'[link](https://evil.invalid)'}]));
});
