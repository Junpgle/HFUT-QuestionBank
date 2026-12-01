import test from 'node:test';
import assert from 'node:assert/strict';
import {CUSTOM_DRAFT_KEY,readCustomExtensionDraft,clearCustomExtensionDraft} from './extensionCustomImport.js';
const now=100000000;
const question={type:'judgment',question:'测试题',options:[],answer:false,explanation:'',category:'全部题目'};
const draft={version:1,name:'计算机网络',source:'学习通自测',receivedAt:now,questions:[question,question]};
function storage(data){let raw=data==null?null:JSON.stringify(data);return {getItem:k=>k===CUSTOM_DRAFT_KEY?raw:null,setItem:(k,v)=>{if(k===CUSTOM_DRAFT_KEY)raw=v},removeItem:k=>{if(k===CUSTOM_DRAFT_KEY)raw=null}};}
test('个人题库导入保留重复题和 false 答案',()=>{const result=readCustomExtensionDraft(storage(draft),now);assert.equal(result.draft.questions.length,2);assert.equal(result.draft.questions[0].answer,false);});
test('手机/PWA 跨标签页时从 localStorage 读取自定义题库并双向清理',()=>{
 const session=storage(null),persistent=storage(draft);
 const result=readCustomExtensionDraft(session,now,persistent);
 assert.equal(result.error,'');assert.equal(result.draft.name,'计算机网络');assert.equal(result.draft.questions.length,2);assert.ok(session.getItem(CUSTOM_DRAFT_KEY),'持久化草稿应提升到当前标签页');
 clearCustomExtensionDraft(session,persistent);
 assert.match(readCustomExtensionDraft(session,now,persistent).error,/未收到/);
});
test('拒绝过期草稿、缺失答案、越界选项；关闭清理草稿',()=>{
 assert.match(readCustomExtensionDraft(storage({...draft,receivedAt:0}),now).error,/过期/);
 assert.match(readCustomExtensionDraft(storage({...draft,questions:[{...question,answer:null}]}),now).error,/答案/);
 assert.match(readCustomExtensionDraft(storage({...draft,questions:[{...question,type:'single',options:['甲','乙'],answer:[2]}]}),now).error,/答案/);
 const s=storage(draft);clearCustomExtensionDraft(s);assert.match(readCustomExtensionDraft(s,now).error,/未收到/);
});
