import {matchTrialFingerprints} from './privateBankTrialProgress.js';
import {matchPrivateBankQuestionIds,matchPrivateBankQuestions,privateBankAnswerIdentity} from './privateBankQuestionIdentity.js';
import {createPrivateBankReadSession} from './privateBankCrypto.js';
import {normalizePrivateBankMetadata,parsePrivateBank} from './privateBanks.js';
import {searchQuestionBank,recommendRelatedQuestions,groupSimilarQuestions} from './questionSearch.js';
import {buildBrowseStats,browseComparator,arrangeBrowseRows} from './browseSort.js';
import {eligibleLearningQuestions} from '../learning/session.js';
import {parseFillAnswer} from './fillAnswer.js';

const banks=new Map();
const sessions=new Map();
const text=value=>String(value??'').normalize('NFKC').toLowerCase().trim();
const answerIndices=q=>{const raw=q.rawAnswer;const values=Array.isArray(raw)?raw:typeof raw==='number'?[raw]:typeof raw==='string'&&/^[A-H\s,;]+$/i.test(raw)?(raw.match(/[A-H]/gi)||[]).map(x=>x.toUpperCase().charCodeAt(0)-65):[Number(raw)];return values.map(Number);};
const validForCram=q=>q?.id&&(q.type==='big'?q.options?.some(Boolean)||q.rawAnswer:q.type==='fill'?parseFillAnswer(q.options?.[0],q.question).length>0:['single','multiple','judgment'].includes(q.type)&&Array.isArray(q.options)&&answerIndices(q).length>0&&answerIndices(q).every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length));
const reference=q=>({id:q.id,type:q.type,category:q.category,lectureId:q.lectureId,masteryEligible:q.masteryEligible!==false,validForCram:Boolean(validForCram(q))});
function requireBank(bankId){
  const value=banks.get(bankId);
  if(!value)throw new Error('私有题库运行环境已失效，请重新打开题库');
  return value;
}
async function answerRevision(question){
  const bytes=new TextEncoder().encode(privateBankAnswerIdentity(question));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
async function makeSummary(bankId,subject,bank){
  const all=Object.values(bank).flat().filter(q=>q?.id);
  const questions=[];
  for(const question of all){
    questions.push({
      ...reference(question),
      answerRevision:await answerRevision(question),
      answerChangedAtVersion:Number(question.answerChangedAtVersion)||1,
      answerChangedAt:typeof question.answerChangedAt==='string'?question.answerChangedAt:null
    });
  }
  return {
    bankId,
    questionCount:all.length,
    questionIds:all.map(q=>q.id),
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
async function handle(type,bankId,payload){
  if(type==='createReadSession'){
    const session=await createPrivateBankReadSession(bankId);
    sessions.set(bankId,session);
    return {sessionId:session.sessionId,clientPublicKey:session.clientPublicKey};
  }
  if(type==='load'){
    const session=sessions.get(bankId);
    if(!session)throw new Error('本次解密会话不存在，请重新读取题库');
    sessions.delete(bankId);
    const payloadData=await session.decrypt(payload.response);
    const subject=normalizePrivateBankMetadata({...payload.response.bank,lectures:payloadData.lectures});
    if(!subject)throw new Error('私有题库授权信息不正确');
    const bank=parsePrivateBank(payloadData,subject);
    const byId=new Map(Object.values(bank).flat().map(q=>[q.id,q]));
    if(!byId.size)throw new Error('题库内容为空');
    const summary=await makeSummary(bankId,subject,bank);
    banks.set(bankId,{subject,bank,byId,all:[...byId.values()],summary});
    return summary;
  }
  if(type==='dispose'){
    sessions.delete(bankId);
    const existing=banks.get(bankId);
    if(existing){
      for(const rows of Object.values(existing.bank))if(Array.isArray(rows))rows.length=0;
      existing.byId.clear();
      existing.all.length=0;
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
  if(type==='matchQuestions'){
    if(!Array.isArray(payload.questions)||payload.questions.length>10000)throw new Error('待匹配题目数量不合法');
    const matches=matchPrivateBankQuestions(all,payload.questions),result=[];
    for(let index=0;index<matches.length;index++)result.push({...matches[index],answerRevision:await answerRevision(payload.questions[index])});
    return result;
  }
  if(type==='getQuestion')return entry.byId.get(payload.questionId)||null;
  if(type==='getQuestions'){
    const ids=Array.isArray(payload.questionIds)?payload.questionIds.slice(0,300):[];
    return ids.map(id=>entry.byId.get(id)).filter(Boolean);
  }
  if(type==='selectQuiz'){
    let source=all;
    const config=payload.config||{};
    if(Number(config.lectureId)>0)source=source.filter(q=>Number(q.lectureId)===Number(config.lectureId));
    if(config.type&&config.type!=='all')source=source.filter(q=>q.type===config.type);
    const brushed=new Set(payload.brushedIds||[]),memorized=new Set(payload.memorizedIds||[]),wrong=new Set(payload.wrongIds||[]),favorite=new Set(payload.favoriteIds||[]),mastered=new Set(payload.masteredIds||[]);
    if(config.filter==='new')source=source.filter(q=>config.mode==='memorize'?!memorized.has(q.id):!brushed.has(q.id));
    else if(config.filter==='wrong')source=source.filter(q=>wrong.has(q.id));
    else if(config.filter==='favorite')source=source.filter(q=>favorite.has(q.id));
    else if(config.filter==='unmastered')source=source.filter(q=>q.masteryEligible!==false&&!mastered.has(q.id));
    else if(config.filter==='mastered')source=source.filter(q=>q.masteryEligible!==false&&mastered.has(q.id));
    const selected=shuffled(source);
    const limit=config.count==='all'?selected.length:Math.max(0,Number(config.count)||0);
    return selected.slice(0,limit).map(reference);
  }
  if(type==='selectByIds'){
    const ids=new Set(Array.isArray(payload.ids)?payload.ids:[]);
    return shuffled(all.filter(q=>ids.has(q.id))).map(reference);
  }
  if(type==='search'){
    const results=searchQuestionBank(all,payload.keyword||'',payload.filters||{},new Set(payload.brushedIds||[]),new Set(payload.favoriteIds||[]));
    return results;
  }
  if(type==='related'){
    const current=entry.byId.get(payload.questionId);
    if(!current)return [];
    return recommendRelatedQuestions(current,all.filter(q=>q.id!==current.id),5,{
      selectedIndices:payload.selectedIndices||[],
      brushedIds:new Set(payload.brushedIds||[]),
      attemptHistory:payload.attemptHistory||[]
    });
  }
  if(type==='browse'){
    const options=payload.options||{};
    const rows=Object.entries(entry.bank).flatMap(([chapterId,questions])=>questions.map(q=>({q,chapterId,number:0})));
    rows.forEach((row,index)=>{row.number=index+1;});
    const term=text(options.keyword);
    const favorites=new Set(payload.favoriteIds||[]),wrong=new Set(payload.wrongIds||[]),mastered=new Set(payload.masteredIds||[]);
    const filtered=rows.filter(({q,chapterId,number})=>
      (options.type==='all'||!options.type||q.type===options.type)&&
      (options.chapter==='all'||options.chapter==null||String(chapterId)===String(options.chapter))&&
      (options.status==='all'||!options.status||
        options.status==='favorite'&&favorites.has(q.id)||
        options.status==='wrong'&&wrong.has(q.id)||
        options.status==='unmastered'&&!mastered.has(q.id))&&
      (!term||String(number)===term||text([q.question,...(q.options||[]),q.explanation].join('\n')).includes(term))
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
