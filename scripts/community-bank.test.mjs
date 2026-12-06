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
test('1506 道题可以一次投稿，超过 2000 道仍拒绝',()=>{
 const rows=Array.from({length:1506},(_,index)=>({...q,question:'习概融合版第 '+(index+1)+' 题'}));
 assert.equal(inspectQuestions(rows).questions.length,1506);
 const tooMany=Array.from({length:2001},(_,index)=>({...q,question:'超限题目 '+(index+1)}));
 assert.throws(()=>inspectQuestions(tooMany),/题量须为 1–2000 道/);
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
  assert.match(meta.id,/^community-[a-f0-9]{32}$/);assert.equal(meta.file,meta.id+'.json');
  if(meta.microfilmBank){assert.equal(meta.legacySubjectId,'microfilm');assert.equal(meta.contributor,'条小条');}
  const rows=JSON.parse(readFileSync(new URL('../hfut-quiz_cf/public/'+meta.file,import.meta.url),'utf8'));
  assert.equal(Object.values(parseCommunityBank(rows,meta)).flat().length,meta.questionCount);
 }
});

test('GitHub 共同作者可选、只允许本人授权的规范主页',()=>{
 const profile='https://github.com/Example-User/';
 assert.equal(validateSubmission(form).submission.githubProfile,undefined);
 const input={...form,contributor:'贡献者',githubProfile:profile,githubCoauthorConsent:true};
 assert.equal(validateSubmission(input).submission.githubProfile,'https://github.com/example-user');
 for(const githubProfile of ['https://evil.example/example','https://github.com/a/b','https://github.com/a?x=1','https://github.com/a#x','https://github.com/a\nCo-authored-by: fake','https://github.com/a--b','http://github.com/example','https://github.com@evil.example/user']){
  assert.throws(()=>validateSubmission({...input,githubProfile}),/GitHub/);
 }
 assert.throws(()=>validateSubmission({...input,githubCoauthorConsent:false}),/授权/);
 assert.throws(()=>validateSubmission({...input,contributor:''}),/公开署名/);
 assert.throws(()=>validateSubmission({...input,contributor:'匿名用户'}),/公开署名/);
});
test('使用 GitHub 公开 ID 构造共同作者提交和 PR 尾注，不使用私人邮箱',async()=>{
 const {resolveContributionCoauthor,contributionCommitArgs,contributionPRBody}=await import('./github-contribution-coauthor.mjs');
 const input={githubProfile:'https://github.com/example-user',githubCoauthorConsent:true};
 const coauthor=await resolveContributionCoauthor(input,async(url,options)=>{
  assert.equal(url,'https://api.github.com/users/example-user');assert.equal(options.redirect,'error');
  return {ok:true,json:async()=>({login:'Example-User',id:12345,type:'User',email:'private@example.test'})};
 },'test');
 assert.equal(coauthor.trailer,'Co-authored-by: Example-User <12345+Example-User@users.noreply.github.com>');
 assert.deepEqual(contributionCommitArgs('feat: test',coauthor),['commit','-m','feat: test','-m',coauthor.trailer]);
 assert.ok(contributionPRBody('审核说明',coauthor).endsWith('\n\n'+coauthor.trailer));
 assert.deepEqual(contributionCommitArgs('feat: test',null),['commit','-m','feat: test']);
 assert.equal(await resolveContributionCoauthor({},()=>assert.fail()),null);
 assert.equal(await resolveContributionCoauthor(input,async()=>({status:404,ok:false})),null);
 assert.equal(await resolveContributionCoauthor(input,async()=>({ok:true,json:async()=>({login:'Example-User',id:12345,type:'Organization'})})),null);
 await assert.rejects(()=>resolveContributionCoauthor(input,async()=>({status:503,ok:false})),/503/);
});
