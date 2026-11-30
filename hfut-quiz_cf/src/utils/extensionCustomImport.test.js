import test from 'node:test';
import assert from 'node:assert/strict';
import {CUSTOM_DRAFT_KEY,readCustomExtensionDraft,clearCustomExtensionDraft} from './extensionCustomImport.js';
const now=100000000;
const question={type:'judgment',question:'测试题',options:[],answer:false,explanation:'',category:'全部题目'};
const draft={version:1,name:'计算机网络',source:'学习通自测',receivedAt:now,questions:[question,question]};
function storage(data){let raw=JSON.stringify(data);return {getItem:k=>k===CUSTOM_DRAFT_KEY?raw:null,removeItem:k=>{if(k===CUSTOM_DRAFT_KEY)raw=null}};}
test('个人题库导入保留重复题和 false 答案',()=>{const result=readCustomExtensionDraft(storage(draft),now);assert.equal(result.draft.questions.length,2);assert.equal(result.draft.questions[0].answer,false);});
test('拒绝过期草稿、缺失答案、越界选项；关闭清理草稿',()=>{assert.match(readCustomExtensionDraft(storage({...draft,receivedAt:0}),now).error,/过期/);assert.match(readCustomExtensionDraft(storage({...draft,questions:[{...question,answer:null}]}),now).error,/答案/);assert.match(readCustomExtensionDraft(storage({...draft,questions:[{...question,type:'single',options:['甲','乙'],answer:[2]}]}),now).error,/答案/);const s=storage(draft);clearCustomExtensionDraft(s);assert.match(readCustomExtensionDraft(s,now).error,/未收到/);});
