import {normalizeQuizElapsedMs} from './quizSessionStats.js';
const PREFIX='qbank-private-practice-v1:';
const modes=new Set(['quiz','memorize','mistakes','favorites']);
const QUESTION_TYPES=['single','multiple','judgment','fill','big'];
const key=(userId,subjectId)=>PREFIX+encodeURIComponent(String(userId))+':'+encodeURIComponent(subjectId);
// Only persist question IDs and numeric option indices, never question text or typed answers.
export function sanitizePrivatePractice(raw,subjectId,version){
  if(!raw||!subjectId?.startsWith('private-')||!modes.has(raw.mode)||!Number.isSafeInteger(raw.currentIndex)||!Array.isArray(raw.questions)||raw.currentIndex<0||raw.currentIndex>=raw.questions.length)return null;
  const bankVersion=Number(raw.bankVersion??raw.version);
  if(raw.subjectId!==subjectId||!Number.isSafeInteger(Number(raw.version))||Number(raw.version)<1||!Number.isSafeInteger(bankVersion)||bankVersion<1||!Number.isSafeInteger(Number(version))||Number(version)<1||bankVersion>Number(raw.version)||bankVersion>Number(version)||Number(raw.version)>Number(version))return null;
  const prefix='PRV-'+subjectId.slice(8)+'-Q';
  const ids=raw.questions.map(q=>q?.id);
  if(ids.some(id=>typeof id!=='string'||!id.startsWith(prefix)||! /^[1-9][0-9]*$/.test(id.slice(prefix.length)))||new Set(ids).size!==ids.length)return null;
  const answerResults={},selectedByQuestion={};
  for(const id of ids){
    const result=raw.answerResults?.[id];
    if(result==='correct'||result==='wrong')answerResults[id]=result;
    const selected=raw.selectedByQuestion?.[id];
    if(Array.isArray(selected)&&selected.every(i=>Number.isInteger(i)&&i>=0&&i<100))selectedByQuestion[id]=selected.slice(0,100);
  }
  const config=raw.quizConfig||{};
  const requestedTypes=Array.isArray(config.type)?config.type:(!config.type||config.type==='all'?QUESTION_TYPES:[config.type]);
  const selectedTypes=QUESTION_TYPES.filter(type=>requestedTypes.includes(type));
  const count=config.count==='all'?'all':config.count==='custom'?'custom':Math.max(1,Math.min(10000,Math.floor(Number(config.count)||20)));
  const customCount=Math.max(1,Math.min(10000,Math.floor(Number(config.customCount)||20)));
  const quizConfig={
    lectureId:Number(config.lectureId)||0,
    count,
    customCount,
    // 空数组表示用户明确取消了全部题型；旧版缺省或 'all' 已在上方转换为完整题型列表。
    type:selectedTypes,
    filter:['all','new','wrong','historicalWrong','favorite','unmastered','mastered'].includes(config.filter)?config.filter:'all'
  };
  return {subjectId,version:Number(version),bankVersion,mode:raw.mode,questions:ids.map(id=>({id})),currentIndex:raw.currentIndex,quizConfig,answerResults,selectedByQuestion,fillInputsByQuestion:{},elapsedMs:normalizeQuizElapsedMs(raw.elapsedMs),updatedAt:Number(raw.updatedAt)||Date.now()};
}
export function readPrivatePractice(userId,subjectId,version){
  if(userId==null)return null;
  try{return sanitizePrivatePractice(JSON.parse(localStorage.getItem(key(userId,subjectId))||'null'),subjectId,version);}catch{return null;}
}
export function writePrivatePractice(userId,subjectId,version,session){
  if(userId==null)return null;
  const safe=session?sanitizePrivatePractice({...session,version,bankVersion:version},subjectId,version):null;
  try{if(safe)localStorage.setItem(key(userId,subjectId),JSON.stringify(safe));else localStorage.removeItem(key(userId,subjectId));}catch{ /* ignore */ }
  return safe;
}
export function clearPrivatePractice(userId,subjectId){
  if(userId==null)return;
  try{if(subjectId)localStorage.removeItem(key(userId,subjectId));else Object.keys(localStorage).filter(k=>k.startsWith(PREFIX+encodeURIComponent(String(userId))+':')).forEach(k=>localStorage.removeItem(k));}catch{ /* ignore */ }
}
export function restorePrivatePractice(session,summary){
  if(!session||!summary?.questions)return null;
  const map=new Map(summary.questions.map(q=>[q.id,q]));
  if(session.questions.some(q=>!map.has(q.id)))return null;
  const bankVersion=Number(session.bankVersion??session.version)||1;
  const answerChangedIds=new Set(summary.questions
    .filter(question=>Number(question.answerChangedAtVersion||1)>bankVersion)
    .map(question=>question.id));
  const answerResults={...session.answerResults},selectedByQuestion={...session.selectedByQuestion};
  for(const id of answerChangedIds){delete answerResults[id];delete selectedByQuestion[id];}
  const quizConfig={...session.quizConfig};
  const chapterIds=new Set((summary.chapters||[]).map(ch=>Number(ch.id)));
  if(Number(quizConfig.lectureId)>0&&summary.chapters&&!chapterIds.has(Number(quizConfig.lectureId)))quizConfig.lectureId=0;
  return {
    ...session,
    questions:session.questions.map(q=>map.get(q.id)),
    quizConfig,
    answerResults,
    selectedByQuestion
  };
}
