import {matchBankImport} from './xigaiImport.js';
import {matchSharedQuestions} from './crossBankProgress.js';
import {matchTrialFingerprints} from './privateBankTrialProgress.js';
import {matchPrivateBankQuestionIds,normalizePrivateBankQuestionAliases} from './privateBankQuestionIdentity.js';
import {createPrivateBankReadSession,decryptPrivateBankResponse,verifyPrivateBankOfflineLease} from './privateBankCrypto.js';
import {
  getOrCreatePrivateBankDevice,
  getPrivateBankOfflineRecord,
  savePrivateBankOfflinePackage,
  markPrivateBankOfflineUse,
  clearPrivateBankOfflineRecord
} from './privateBankOfflineStorage.js';
import {normalizePrivateBankMetadata,parsePrivateBank} from './privateBanks.js';
import {searchQuestionBank,matchesSearchKeyword,recommendRelatedQuestions,groupSimilarQuestions,orderedSimilarQuestionGroups,orderQuestionsBySimilarity} from './questionSearch.js';
import {buildBrowseStats,browseComparator,arrangeBrowseRows} from './browseSort.js';
import {eligibleLearningQuestions} from '../learning/session.js';
import {parseFillAnswer} from './fillAnswer.js';
import {toPrivateQuestionReference} from './privateBankReferences.js';

const banks=new Map();
const sessions=new Map();
const offlineStatuses=new Map();
const answerIndices=q=>{const raw=q.rawAnswer;const values=Array.isArray(raw)?raw:typeof raw==='number'?[raw]:typeof raw==='string'&&/^[A-H\s,;]+$/i.test(raw)?(raw.match(/[A-H]/gi)||[]).map(x=>x.toUpperCase().charCodeAt(0)-65):[Number(raw)];return values.map(Number);};
const validForCram=q=>q?.id&&(q.type==='big'?q.options?.some(Boolean)||q.rawAnswer:q.type==='fill'?parseFillAnswer(q.options?.[0],q.question).length>0:['single','multiple','judgment'].includes(q.type)&&Array.isArray(q.options)&&answerIndices(q).length>0&&answerIndices(q).every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length));
const reference=q=>toPrivateQuestionReference(q,Boolean(validForCram(q)));
function requireBank(bankId){
  const value=banks.get(bankId);
  if(!value)throw new Error('私有题库运行环境已失效，请重新打开题库');
  return value;
}
function makeSummary(bankId,subject,bank,questionAliases=[]){
  const all=Object.values(bank).flat().filter(q=>q?.id);
  const questions=all.map(question=>({
    ...reference(question),
    answerChangedAtVersion:Number(question.answerChangedAtVersion)||1
  }));
  return {
    bankId,
    version:Math.max(1,Number(subject.version)||1),
    questionCount:all.length,
    questionIds:all.map(q=>q.id),
    questionAliases,
    nonMasteryIds:all.filter(q=>q.masteryEligible===false).map(q=>q.id),
    chapters:subject.lectures.map(ch=>({id:ch.id,name:ch.name,count:(bank[ch.id]||[]).length})),
    questions
  };
}
function shuffled(items){
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function installBank(bankId,bankMeta,payloadData){
  const subject=normalizePrivateBankMetadata({...bankMeta,lectures:payloadData.lectures});
  if(!subject)throw new Error('私有题库授权信息不正确');
  const bank=parsePrivateBank(payloadData,subject);
  const byId=new Map(Object.values(bank).flat().map(q=>[q.id,q]));
  if(!byId.size)throw new Error('题库内容为空');
  const questionAliases=normalizePrivateBankQuestionAliases(payloadData.questionAliases,bankId,byId.keys());
  const summary=makeSummary(bankId,subject,bank,questionAliases);
  banks.set(bankId,{subject,bank,byId,all:[...byId.values()],summary,similarGroups:null});
  return summary;
}
function getSimilarGroups(entry){
  if(!Array.isArray(entry.similarGroups))entry.similarGroups=orderedSimilarQuestionGroups(entry.all).map(group=>group.map(index=>entry.all[index]?.id).filter(Boolean));
  return entry.similarGroups;
}
async function handle(type,bankId,payload){
  if(type==='createReadSession'){
    const userId=Number(payload.userId)||0;
    let device=null;
    if(userId>0){
      try{device=await getOrCreatePrivateBankDevice(userId,bankId);}
      catch(error){console.warn('[private bank offline device unavailable]',error?.message||error);}
    }
    const session=await createPrivateBankReadSession(bankId,undefined,device);
    sessions.set(bankId,{session,device,userId});
    return {sessionId:session.sessionId,clientPublicKey:session.clientPublicKey,deviceId:session.deviceId,offlineCapable:Boolean(device)};
  }
  if(type==='load'){
    const active=sessions.get(bankId);
    if(!active)throw new Error('本次解密会话不存在，请重新读取题库');
    sessions.delete(bankId);
    const response=payload.response;
    if(String(response?.bank?.bankId)!==String(bankId))throw new Error('私有题库密文与题库编号不匹配');
    const payloadData=await active.session.decrypt(response);
    const summary=installBank(bankId,response.bank,payloadData);
    let offlineReady=false,expiresAt=null;
    if(active.device&&response?.offlineLease){
      try{
        const lease=await verifyPrivateBankOfflineLease(response.offlineLease,{
          bankId,userId:active.userId,deviceId:active.device.deviceId,version:response.version
        });
        await savePrivateBankOfflinePackage(active.device,response,lease);
        offlineReady=true;expiresAt=lease.expiresAt;
      }catch(error){
        console.warn('[private bank offline cache skipped]',error?.message||error);
      }
    }
    offlineStatuses.set(bankId,{mode:'online',offlineReady,expiresAt});
    return summary;
  }
  if(type==='loadOffline'){
    sessions.delete(bankId);
    const userId=Number(payload.userId);
    const record=await getPrivateBankOfflineRecord(userId,bankId);
    if(!record)throw new Error('本设备尚未下载该私有题库，请联网打开一次后即可离线使用');
    const response=record.offlinePackage.response;
    if(String(response?.bank?.bankId)!==String(bankId))throw new Error('本机离线副本与当前题库编号不匹配');
    const lease=await verifyPrivateBankOfflineLease(record.offlinePackage.lease,{
      bankId,userId,deviceId:record.deviceId,version:response.version,lastSeenAt:record.lastSeenAt
    });
    const payloadData=await decryptPrivateBankResponse(bankId,response,record.privateKey,{allowExpiredSession:true});
    await markPrivateBankOfflineUse(userId,bankId);
    const summary=installBank(bankId,response.bank,payloadData);
    offlineStatuses.set(bankId,{mode:'offline',offlineReady:true,expiresAt:lease.expiresAt});
    return {summary,bank:response.bank,leaseExpiresAt:lease.expiresAt};
  }
  if(type==='offlineDeviceInfo'){
    const userId=Number(payload.userId);
    if(!Number.isSafeInteger(userId)||userId<=0)throw new Error('请先登录后再验证离线授权');
    const device=await getOrCreatePrivateBankDevice(userId,bankId);
    const session=await createPrivateBankReadSession(bankId,undefined,device);
    return {clientPublicKey:session.clientPublicKey,deviceId:device.deviceId};
  }
  if(type==='refreshOfflineLease'){
    const userId=Number(payload.userId);
    const record=await getPrivateBankOfflineRecord(userId,bankId);
    if(!record)throw new Error('本机离线题库副本不存在，无法续期');
    const device=await getOrCreatePrivateBankDevice(userId,bankId);
    if(device.deviceId!==record.deviceId)throw new Error('本机离线设备身份已变化，请重新联网下载题库');
    const serverVersion=Number(payload.version);
    const lease=await verifyPrivateBankOfflineLease(payload.offlineLease,{
      bankId,userId,deviceId:device.deviceId,version:serverVersion
    });
    const cachedResponse=record.offlinePackage.response;
    if(Number(cachedResponse?.version)!==serverVersion){
      offlineStatuses.set(bankId,{mode:'offline',offlineReady:false,versionChanged:true,expiresAt:lease.expiresAt});
      return {offlineReady:false,versionChanged:true,serverVersion,expiresAt:lease.expiresAt};
    }
    const updatedResponse={...cachedResponse,offlineLease:payload.offlineLease};
    await savePrivateBankOfflinePackage(device,updatedResponse,lease);
    const status={mode:'online',offlineReady:true,expiresAt:lease.expiresAt};
    offlineStatuses.set(bankId,status);
    return status;
  }
  if(type==='offlineStatus')return offlineStatuses.get(bankId)||null;
  if(type==='clearOffline'){
    await clearPrivateBankOfflineRecord(Number(payload.userId),bankId);
    return true;
  }
  if(type==='dispose'){
    sessions.delete(bankId);
    offlineStatuses.delete(bankId);
    const existing=banks.get(bankId);
    if(existing){
      for(const rows of Object.values(existing.bank))if(Array.isArray(rows))rows.length=0;
      existing.byId.clear();
      existing.all.length=0;
      existing.similarGroups=null;
      banks.delete(bankId);
    }
    return true;
  }
  const entry=requireBank(bankId);
  const all=entry.all;
  if(type==='summary')return entry.summary;
  if(type==='matchTrialFingerprints')return matchTrialFingerprints(entry.byId,payload.fingerprints);
  if(type==='matchQuestionIds'){
    if(!Array.isArray(payload.questions)||payload.questions.length>10000)throw new Error('待匹配题目数量不合法');
    return matchPrivateBankQuestionIds(all,payload.questions);
  }
  if(type==='matchSharedQuestions')return matchSharedQuestions(all,payload.questions);
  if(type==='matchQuestions'){
    if(!Array.isArray(payload.questions)||payload.questions.length>10000)throw new Error('待匹配题目数量不合法');
    return matchBankImport(all,payload.questions,bankId,entry.summary.version);
  }
  if(type==='getQuestion')return entry.byId.get(payload.questionId)||null;
  if(type==='similarGroups')return getSimilarGroups(entry);
  if(type==='similarGroup'){
    const group=getSimilarGroups(entry).find(ids=>ids.includes(payload.questionId))||[];
    return group.filter(id=>id!==payload.questionId).map(id=>reference(entry.byId.get(id))).filter(Boolean);
  }
  if(type==='selectQuiz'){
    let source=all;
    const config=payload.config||{};
    if(Number(config.lectureId)>0)source=source.filter(q=>Number(q.lectureId)===Number(config.lectureId));
    if(Array.isArray(config.type))source=source.filter(q=>config.type.includes(q.type));
    else if(config.type&&config.type!=='all')source=source.filter(q=>q.type===config.type);
    const brushed=new Set(payload.brushedIds||[]),memorized=new Set(payload.memorizedIds||[]),wrong=new Set(payload.wrongIds||[]),favorite=new Set(payload.favoriteIds||[]),mastered=new Set(payload.masteredIds||[]);
    if(config.filter==='new')source=source.filter(q=>config.mode==='memorize'?!memorized.has(q.id):!brushed.has(q.id));
    else if(config.filter==='wrong')source=source.filter(q=>wrong.has(q.id));
    else if(config.filter==='favorite')source=source.filter(q=>favorite.has(q.id));
    else if(config.filter==='unmastered')source=source.filter(q=>q.masteryEligible!==false&&!mastered.has(q.id));
    else if(config.filter==='mastered')source=source.filter(q=>q.masteryEligible!==false&&mastered.has(q.id));
    const selected=shuffled(source);
    const requestedLimit=config.count==='custom'?Number(config.customCount):Number(config.count);
    const limit=config.count==='all'
      ? selected.length
      : Math.min(selected.length,Math.max(1,Math.floor(Number.isSafeInteger(requestedLimit)&&requestedLimit>0?requestedLimit:20)));
    const picked=selected.slice(0,limit);
    // Private and public quiz sessions use the same similar-question grouping.
    const ordered=orderQuestionsBySimilarity(picked);
    return ordered.map(reference);
  }
  if(type==='selectByIds'){
    const rawIds=Array.isArray(payload.ids)?payload.ids:[];
    if(payload.preserveOrder){
      return rawIds.map(id=>entry.byId.get(id)).filter(Boolean).map(reference);
    }
    const ids=new Set(rawIds);
    const picked=shuffled(all.filter(q=>ids.has(q.id)));
    const ordered=payload.groupSimilar?orderQuestionsBySimilarity(picked):picked;
    return ordered.map(reference);
  }
  if(type==='search'){
    const results=searchQuestionBank(all,payload.keyword||'',payload.filters||{},new Set(payload.brushedIds||[]),new Set(payload.favoriteIds||[]));
    return results.map(reference);
  }
  if(type==='related'){
    const current=entry.byId.get(payload.questionId);
    if(!current)return [];
    return recommendRelatedQuestions(current,all.filter(q=>q.id!==current.id),5,{
      selectedIndices:payload.selectedIndices||[],
      brushedIds:new Set(payload.brushedIds||[]),
      attemptHistory:payload.attemptHistory||[]
    }).map(({question,...suggestion})=>({...suggestion,question:reference(question)}));
  }
  if(type==='browse'){
    const options=payload.options||{};
    const rows=Object.entries(entry.bank).flatMap(([chapterId,questions])=>questions.map(q=>({q,chapterId,number:0})));
    rows.forEach((row,index)=>{row.number=index+1;});
    const favorites=new Set(payload.favoriteIds||[]),wrong=new Set(payload.wrongIds||[]),mastered=new Set(payload.masteredIds||[]);
    const searchScope=options.searchScope||'all';
    const filtered=rows.filter(({q,chapterId,number})=>
      (options.type==='all'||!options.type||q.type===options.type)&&
      (options.chapter==='all'||options.chapter==null||String(chapterId)===String(options.chapter))&&
      (options.status==='all'||!options.status||
        options.status==='favorite'&&favorites.has(q.id)||
        options.status==='wrong'&&wrong.has(q.id)||
        options.status==='unmastered'&&!mastered.has(q.id))&&
      matchesSearchKeyword(q,options.keyword,searchScope,number)
    );
    const sort=options.sort||'original';
    const stats=buildBrowseStats(payload.attemptHistory||[]);
    const compare=browseComparator(sort,stats,{masteredIds:mastered,favoriteIds:favorites});
    const groups=options.order==='similar'?groupSimilarQuestions(rows.map(row=>row.q)):[];
    const display=arrangeBrowseRows({filtered,rows,groups,grouped:options.order==='similar',sort,compare});
    return {total:display.length,rows:display.map(({row,groupLabel})=>({id:row.q.id,chapterId:Number(row.chapterId),number:row.number,groupLabel:groupLabel||null}))};
  }
  if(type==='eligibleLearning'){
    return eligibleLearningQuestions(entry.summary.questions,payload.scope||'all',payload.exclusions||{});
  }
  throw new Error('未知的私有题库操作');
}
self.addEventListener('message',async event=>{
  const {id,type,bankId,payload={}}=event.data||{};
  if(!Number.isSafeInteger(id)||typeof type!=='string'||typeof bankId!=='string')return;
  try{self.postMessage({id,success:true,data:await handle(type,bankId,payload)});}
  catch(error){self.postMessage({id,success:false,error:String(error?.message||'私有题库处理失败')});}
});
