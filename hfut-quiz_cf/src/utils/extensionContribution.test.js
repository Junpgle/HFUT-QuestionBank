import test from 'node:test';
import assert from 'node:assert/strict';
import {DRAFT_KEY,readExtensionDraft,clearExtensionDraft,inferExtensionSourceType} from './extensionContribution.js';
import {SOURCES,validateSubmission} from './communityBankContract.js';
import {CUSTOM_DRAFT_KEY,readCustomExtensionDraft} from './extensionCustomImport.js';
import {privacyReturnPath} from './privacyNavigation.js';
const now=100000000;
const draft={version:1,name:'计算机网络',source:'学习通题库 · 2026秋',receivedAt:now,questions:[{type:'judgment',question:'测试题',answer:false}]};
const storage=(value,key=DRAFT_KEY)=>{let s=value==null?null:JSON.stringify(value);return {getItem:k=>k===key?s:null,setItem:(k,v)=>{if(k===key)s=v;},removeItem:k=>{if(k===key)s=null;}};};
test('扩展草稿校验、对错保真、超时和清除',()=>{
 const s=storage(draft),result=readExtensionDraft(s,now);
 assert.equal(result.draft.name,'计算机网络');assert.deepEqual(result.report.questions[0].rawAnswer,[1]);
 assert.match(readExtensionDraft(storage({...draft,questions:[{type:'judgment',question:'缺答案'}]}),now).error,/判断题/);
 assert.match(readExtensionDraft(storage({...draft,receivedAt:0}),now).error,/过期/);
 clearExtensionDraft(s);assert.match(readExtensionDraft(s,now).error,/未收到/);
});
test('手机/PWA 跨标签页时从 localStorage 读取公开投稿草稿并双向清理',()=>{
 const session=storage(null),persistent=storage(draft);
 const result=readExtensionDraft(session,now,persistent);
 assert.equal(result.error,'');assert.equal(result.draft.name,'计算机网络');assert.equal(result.report.questions.length,1);assert.ok(session.getItem(DRAFT_KEY),'持久化草稿应提升到当前标签页');
 clearExtensionDraft(session,persistent);
 assert.match(readExtensionDraft(session,now,persistent).error,/未收到/);
});
test('隐私确认返回仅允许固定投稿路由，拒绝任意跳转',()=>{
 assert.equal(privacyReturnPath('#/?view=bank-square&contribute=extension'),'/?view=bank-square&contribute=extension');
 assert.equal(privacyReturnPath('https://example.com'),'/' );
 assert.equal(privacyReturnPath('#/?view=bank-square&contribute=extension&next=https://example.com'),'/?view=bank-square&contribute=extension');
});

test('自定义题库导入保留隐私确认返回路径',()=>{
 assert.equal(privacyReturnPath('#/?import=extension&next=https://example.com'),'/?import=extension');
});

test('扩展来源类型会根据学习平台自动识别',()=>{
 assert.equal(inferExtensionSourceType('学习通自测 · 计算机网络'),'学习通自测');
 assert.equal(inferExtensionSourceType('雨课堂自测 · 英语国家社会与文化作业三'),'雨课堂自测');
 assert.equal(inferExtensionSourceType('学习通、雨课堂题库 · 混合题库'),'其他');
 assert.equal(inferExtensionSourceType(''),'其他');
});
test('雨课堂来源类型可通过前后端共用的投稿契约',()=>{
 assert.ok(SOURCES.includes('雨课堂自测'));
 const result=validateSubmission({
  name:'英语国家社会与文化作业三',category:'公共课程',sourceType:'雨课堂自测',
  source:'雨课堂自测 · 英语国家社会与文化作业三',license:'本人拥有公开分享权利并允许非商业分享',
  contributor:'',hasRights:true,publishConsent:true,
  questions:[{type:'single',question:'Which author is NOT a Nobel Prize winner?',options:['Ernest Hemingway.','Eugene O’Neill.','William Faulkner.','F. Scott Fitzgerald.'],answer:[3],category:'全部题目',explanation:''}]
 });
 assert.equal(result.submission.sourceType,'雨课堂自测');
});
test('Qbank Collector 的五种题型交接草稿可被 Qbank 私人导入接口读取',()=>{
 const payload={
  version:1,name:'英语国家社会与文化作业三',source:'雨课堂自测 · 英语国家社会与文化作业三',receivedAt:now,
  questions:[
   {type:'single',question:'选择题',options:['A','B'],answer:[1],explanation:'',category:'全部题目'},
   {type:'multiple',question:'多选题',options:['A','B','C'],answer:[0,2],explanation:'',category:'全部题目'},
   {type:'judgment',question:'判断题',options:[],answer:false,explanation:'',category:'全部题目'},
   {type:'fill',question:'填空题 [填空1]',options:[],answer:'填空1：答案',explanation:'',category:'全部题目'},
   {type:'big',question:'简答题',options:[],answer:'参考答案',explanation:'',category:'全部题目'}
  ]
 };
 let raw=JSON.stringify(payload);
 const s={getItem:key=>key===CUSTOM_DRAFT_KEY?raw:null,removeItem:key=>{if(key===CUSTOM_DRAFT_KEY)raw=null;}};
 const result=readCustomExtensionDraft(s,now);
 assert.equal(result.error,'');
 assert.equal(result.draft.name,payload.name);
 assert.equal(result.draft.questions.length,5);
 assert.deepEqual(result.draft.questions.map(q=>q.type),['single','multiple','judgment','fill','big']);
 assert.deepEqual(result.draft.questions[1].answer,[0,2]);
 assert.equal(result.draft.questions[2].answer,false);
});
