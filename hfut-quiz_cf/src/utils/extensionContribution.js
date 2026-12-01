import {MAX_BANK_BYTES,inspectQuestions} from './communityBankContract.js';
import {readExtensionDraftValue,clearExtensionDraftValue} from './extensionDraftStorage.js';
export const DRAFT_KEY='qbank_extension_contribution_v1';
export const DRAFT_ROUTE='/?view=bank-square&contribute=extension';

export function inferExtensionSourceType(source=''){
 const value=String(source||'');const chaoxing=value.includes('学习通'),rain=value.includes('雨课堂');
 if(rain&&!chaoxing)return '雨课堂自测';
 if(chaoxing&&!rain)return '学习通自测';
 return '其他';
}
export function readExtensionDraft(storage=globalThis.sessionStorage,now=Date.now(),fallbackStorage=globalThis.localStorage){
 try{
  const raw=readExtensionDraftValue(DRAFT_KEY,storage,fallbackStorage);
  if(!raw)return {draft:null,report:null,error:'未收到扩展草稿，请在扩展重新点击「贡献至 Qbank」，或手动上传 JSON。'};
  if(new TextEncoder().encode(raw).length>MAX_BANK_BYTES+1000)throw Error('草稿过大');
  const draft=JSON.parse(raw);
  if(draft?.version!==1||!Number.isFinite(draft.receivedAt)||draft.receivedAt>now+60000||now-draft.receivedAt>86400000){
   clearExtensionDraft(storage,fallbackStorage);
   throw Error('草稿已过期或版本不支持，请重新交接');
  }
  if(typeof draft.name!=='string'||draft.name.length>100||typeof draft.source!=='string'||draft.source.length>500)throw Error('课程元数据不合法');
  return {draft:{name:draft.name,source:draft.source},report:inspectQuestions(draft.questions),error:''};
 }catch(e){return {draft:null,report:null,error:'扩展草稿无法载入：'+(e.message||'请重新导出')};}
}
export function clearExtensionDraft(storage=globalThis.sessionStorage,fallbackStorage=globalThis.localStorage){
 clearExtensionDraftValue(DRAFT_KEY,storage,fallbackStorage);
}
