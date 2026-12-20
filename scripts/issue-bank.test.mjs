import test from 'node:test';
import assert from 'node:assert/strict';
import {parseIssue,issueBankId,parseAttachment,downloadAttachment,prepareNewIssueBank,appendIssueBank} from './issue-bank.mjs';
import {parseCommunityBank} from '../hfut-quiz_cf/src/utils/communityBanks.js';
import {MAX_BANK_BYTES} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
const issue={number:42,title:'[题库投稿] 测试',user:{login:'test-user'},body:[
 '### 课程名称','测试课程','### 课程分类','专业课程','### 来源类型','个人整理','### 题目来源','原创练习','### 分享授权','允许公开分享','### 题库文件','[test.json](https://github.com/user-attachments/files/123/test.json)','### 题库署名','Junpgle','### 投稿确认','- [x] 我有权公开分享这些题目，并同意在公开 Issue 和审核 PR 中展示投稿内容。'
].join('\n\n')};
const q={type:'single',question:'测试题',options:['正确答案','其他答案'],answer:'A',category:'第一章'};
test('表单解析与权限校验',()=>{
 const form=parseIssue(issue);assert.equal(form.contributor,'Junpgle');assert.equal(form.name,'测试课程');
 assert.equal(parseIssue({...issue,body:issue.body.replace('Junpgle','')}).contributor,'');
 assert.equal(parseIssue({...issue,body:issue.body.replace('Junpgle','_No response_')}).contributor,'');
 assert.equal(parseIssue({...issue,body:issue.body.replace('Junpgle','GitHub 用户名')}).contributor,'test-user');
 assert.equal(parseIssue({...issue,body:issue.body.replace('Junpgle','题库内匿名')}).contributor,'');
 assert.throws(()=>prepareNewIssueBank(42,{...form,contributor:'昵称'.repeat(13)},[q]),/长度/);
 assert.throws(()=>parseIssue({...issue,body:issue.body.replace('[x]','[ ]')}),/确认/);
 assert.throws(()=>parseIssue({...issue,body:issue.body.replace('github.com/user-attachments','example.com/user-attachments')}),/附件/);
 assert.throws(()=>parseIssue({...issue,body:issue.body+'\n### 课程名称\n重复'}),/重复/);
});
test('只接受规范 JSON 并拒绝任意重定向',async()=>{
 assert.deepEqual(parseAttachment(Buffer.from(JSON.stringify({questions:[q]})),'test.json'),[q]);
 assert.throws(()=>parseAttachment(Buffer.from('{}'),'test.json'),/数组/);
 assert.throws(()=>parseAttachment(Buffer.alloc(MAX_BANK_BYTES+50001),'test.json'),/过大/);
 assert.throws(()=>parseAttachment(Buffer.from('bad'),'test.zip'),/ZIP/);
 await assert.rejects(downloadAttachment(parseIssue(issue).url,async()=>new Response(null,{status:302,headers:{location:'https://evil.example/file'}})),/不可信/);
 await assert.rejects(downloadAttachment(parseIssue(issue).url,async()=>new Response(Buffer.alloc(MAX_BANK_BYTES+50001))),/过大/);
});
test('新题库和增量保留稳定 ID、章节及来源，拒绝冲突',()=>{
 const form=parseIssue(issue),first=prepareNewIssueBank(42,form,[q]);
 assert.equal(first.metadata.id,'community-'+issueBankId(42));
 assert.equal(first.metadata.contributor,'Junpgle');
 assert.equal(first.rows[0].id,'COMM-'+issueBankId(42)+'-Q1');
 const next=appendIssueBank(43,form,[q,{...q,question:'新题',category:'第二章'}],first.metadata,first.rows);
 assert.deepEqual(next.rows[0],first.rows[0]);assert.equal(next.report.skipped,1);assert.equal(next.rows[1].id,'COMM-'+issueBankId(42)+'-Q2');
 assert.equal(next.metadata.lectures[1].name,'第二章');
 assert.equal(next.metadata.contributions[0].issue,43);
 assert.equal(next.metadata.contributions[0].contributor,'Junpgle');
 assert.equal(Object.values(parseCommunityBank(next.rows,next.metadata)).flat().length,2);
 assert.throws(()=>appendIssueBank(44,form,[{...q,answer:'B'}],first.metadata,first.rows),/冲突/);
});
