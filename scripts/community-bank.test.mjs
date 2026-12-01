import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectQuestions,prepareCommunityBank,validateSubmission,communityQuestionBelongs} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
import {parseCommunityBank} from '../hfut-quiz_cf/src/utils/communityBanks.js';
import {getQuestionSubjectId} from '../hfut-quiz_cf/src/utils/questionId.js';
const q={type:'single',question:'TCP?',options:['A text','B text'],answer:'B',category:'传输层'};
const form={name:'计算机网络测试',category:'专业课程',sourceType:'个人整理',source:'原创练习',license:'本人允许非商业公开分享',contributor:'',hasRights:true,publishConsent:true,questions:[q]};
const id='0123456789abcdef0123456789abcdef';
test('严格校验、重复检测和答案冲突',()=>{
 assert.throws(()=>inspectQuestions([{...q,answer:'C'}]),/越界/);
 assert.throws(()=>inspectQuestions([{...q,answer:'B other'}]),/答案/);
 assert.throws(()=>inspectQuestions([{type:'judgment',question:'测试'}]),/true/);
 assert.throws(()=>inspectQuestions([{type:'fill',question:'测试',answer:''}]),/必填/);
 assert.throws(()=>validateSubmission({...form,publishConsent:false}),/同意/);
 assert.deepEqual(inspectQuestions([q,{...q,options:[...q.options].reverse(),answer:'A'}]).duplicates,[[1,2]]);
 assert.throws(()=>validateSubmission({...form,questions:[q,{...q,answer:'A'}]}),/不同答案/);
});
test('通用题库保留五种题型、章节和稳定 ID',()=>{
 const {metadata,rows}=prepareCommunityBank(id,{...form,questions:[q,{type:'multiple',question:'多选',options:['一','二','三'],answer:'AC'},{type:'judgment',question:'判断',answer:false},{type:'fill',question:'填空',answer:'TCP'},{type:'big',question:'简答',answer:'参考答案'}]});
 const bank=parseCommunityBank(rows,metadata);
 assert.equal(Object.values(bank).flat().length,5);
 assert.equal(metadata.lectures.length,2);
 assert.equal(rows[0].id,'COMM-'+id+'-Q1');
 assert.equal(getQuestionSubjectId(rows[0].id),metadata.id);
 assert.ok(communityQuestionBelongs(metadata.id,rows[0].id));
 assert.ok(!communityQuestionBelongs('community-'+'f'.repeat(32),rows[0].id));
 assert.deepEqual(rows[2].rawAnswer,[1]);
 assert.equal(rows[3].options[0],'TCP');
 assert.throws(()=>parseCommunityBank([rows[0],rows[0]],{...metadata,questionCount:2}),/重复/);
});
test('审核通过的每个通用题库都可解析且注册表无重复',()=>{
 const registry=JSON.parse(readFileSync(new URL('../hfut-quiz_cf/src/config/community-banks.json',import.meta.url),'utf8'));
 assert.equal(new Set(registry.map(x=>x.id)).size,registry.length);
 for(const meta of registry){
  if(meta.microfilmBank){
   assert.equal(meta.id,'microfilm');assert.equal(meta.file,'microfilm.json');assert.equal(meta.contributor,'盛夏');
  }else{
   assert.match(meta.id,/^community-[a-f0-9]{32}$/);assert.equal(meta.file,meta.id+'.json');
  }
  const rows=JSON.parse(readFileSync(new URL('../hfut-quiz_cf/public/'+meta.file,import.meta.url),'utf8'));
  assert.equal(Object.values(parseCommunityBank(rows,meta)).flat().length,meta.questionCount);
 }
});
