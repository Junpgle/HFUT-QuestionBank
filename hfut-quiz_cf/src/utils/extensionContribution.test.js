import test from 'node:test';
import assert from 'node:assert/strict';
import {DRAFT_KEY,readExtensionDraft,clearExtensionDraft} from './extensionContribution.js';
import {privacyReturnPath} from './privacyNavigation.js';
const now=100000000;
const draft={version:1,name:'计算机网络',source:'学习通题库 · 2026秋',receivedAt:now,questions:[{type:'judgment',question:'测试题',answer:false}]};
const storage=value=>{let s=value===undefined?null:JSON.stringify(value);return {getItem:k=>k===DRAFT_KEY?s:null,removeItem:k=>{if(k===DRAFT_KEY)s=null;}};};
test('扩展草稿校验、对错保真、超时和清除',()=>{
 const s=storage(draft),result=readExtensionDraft(s,now);
 assert.equal(result.draft.name,'计算机网络');assert.deepEqual(result.report.questions[0].rawAnswer,[1]);
 assert.match(readExtensionDraft(storage({...draft,questions:[{type:'judgment',question:'缺答案'}]}),now).error,/判断题/);
 assert.match(readExtensionDraft(storage({...draft,receivedAt:0}),now).error,/过期/);
 clearExtensionDraft(s);assert.match(readExtensionDraft(s,now).error,/未收到/);
});
test('隐私确认返回仅允许固定投稿路由，拒绝任意跳转',()=>{
 assert.equal(privacyReturnPath('#/?view=bank-square&contribute=extension'),'/?view=bank-square&contribute=extension');
 assert.equal(privacyReturnPath('https://example.com'),'/' );
 assert.equal(privacyReturnPath('#/?view=bank-square&contribute=extension&next=https://example.com'),'/?view=bank-square&contribute=extension');
});

test('自定义题库导入保留隐私确认返回路径',()=>{
 assert.equal(privacyReturnPath('#/?import=extension&next=https://example.com'),'/?import=extension');
});
