import {MAX_BANK_BYTES,MAX_BANK_QUESTIONS,TYPES} from './communityBankContract.js';
import {readExtensionDraftValue,clearExtensionDraftValue} from './extensionDraftStorage.js';

export const CUSTOM_DRAFT_KEY='qbank_extension_custom_v1';
export const CUSTOM_DRAFT_ROUTE='/?import=extension';

// Private imports keep duplicates and use the existing custom-bank parser.
// Prefer same-tab sessionStorage, then fall back to persistent storage for mobile/PWA handoff.
export function readCustomExtensionDraft(storage=globalThis.sessionStorage,now=Date.now(),fallbackStorage=globalThis.localStorage){
 try{
  const raw=readExtensionDraftValue(CUSTOM_DRAFT_KEY,storage,fallbackStorage);
  if(!raw)throw Error('未收到扩展题库，请在 Qbank Collector 重新点击「导入自定义题库」');
  if(new TextEncoder().encode(raw).length>MAX_BANK_BYTES+1000)throw Error('题库过大，请分批导入');
  const data=JSON.parse(raw);
  if(data?.version!==1||!Number.isFinite(data.receivedAt)||data.receivedAt>now+60000||now-data.receivedAt>86400000){
   clearCustomExtensionDraft(storage,fallbackStorage);
   throw Error('草稿已过期或版本不支持，请重新交接');
  }
  if(typeof data.name!=='string'||!data.name.trim()||data.name.length>100||typeof data.source!=='string'||data.source.length>500)throw Error('课程信息不合法');
  if(!Array.isArray(data.questions)||!data.questions.length||data.questions.length>MAX_BANK_QUESTIONS)throw Error('题量不合法');
  const questions=data.questions.map((q,i)=>{
   const fail=()=>{throw Error('第 '+(i+1)+' 题格式或答案不合法');};
   if(!q||!TYPES.includes(q.type)||typeof q.question!=='string'||!q.question.trim()||!Array.isArray(q.options)||q.options.some(x=>typeof x!=='string')||typeof q.explanation!=='string'||typeof q.category!=='string')fail();
   if(q.type==='single'||q.type==='multiple'){
    if(q.options.length<2||q.options.length>8||q.options.some(x=>!x.trim())||!Array.isArray(q.answer)||!q.answer.length||new Set(q.answer).size!==q.answer.length||q.answer.some(x=>!Number.isInteger(x)||x<0||x>=q.options.length)||(q.type==='single'&&q.answer.length!==1))fail();
   }else if(q.type==='judgment'){if(typeof q.answer!=='boolean')fail();}
   else if(typeof q.answer!=='string'||!q.answer.trim())fail();
   const category=q.category.trim()||'全部题目';
   if(Object.prototype.hasOwnProperty.call(Object.prototype,category)||category==='prototype')fail();
   return {type:q.type,question:q.question,options:q.options,answer:q.answer,explanation:q.explanation,category};
  });
  return {draft:{name:data.name.trim(),source:data.source,questions},error:''};
 }catch(e){return {draft:null,error:e.message||'扩展题库无法载入'};}
}
export function clearCustomExtensionDraft(storage=globalThis.sessionStorage,fallbackStorage=globalThis.localStorage){
 clearExtensionDraftValue(CUSTOM_DRAFT_KEY,storage,fallbackStorage);
}
