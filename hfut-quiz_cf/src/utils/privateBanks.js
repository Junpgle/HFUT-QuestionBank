import {normalizeQuestion} from './communityBankContract.js';
import {withMemoryKeywords} from './deriveMemoryKeywords.js';

const BANK_ID=/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;

export function normalizePrivateBankMetadata(raw){
  if(!raw||typeof raw!=='object')return null;
  const bankId=String(raw.bankId||'');
  if(!BANK_ID.test(bankId)||raw.privateBank===false)return null;
  if(raw.lectures!==undefined&&raw.lectures!==null&&!Array.isArray(raw.lectures))return null;
  const lectures=Array.isArray(raw.lectures)?raw.lectures.filter(ch=>ch&&Number.isSafeInteger(Number(ch.id))&&String(ch.name||'').trim()).map(ch=>({id:Number(ch.id),name:String(ch.name).trim()})):[];
  if(Array.isArray(raw.lectures)&&raw.lectures.length>0&&!lectures.length)return null;
  const seen=new Set();
  for(const chapter of lectures){if(chapter.id<=0||seen.has(chapter.id))return null;seen.add(chapter.id);}
  const name=String(raw.name||'').trim();
  if(!name)return null;
  return {
    id:'private-'+bankId,
    bankId,
    privateBank:true,
    owner:raw.owner===true,
    role:raw.role||(raw.owner===true?'owner':'unlocked'),
    grantCount:raw.owner===true?Math.max(0,Number(raw.grantCount)||0):undefined,
    name,
    shortName:String(raw.shortName||name),
    category:String(raw.category||'其他'),
    description:String(raw.description||'邀请码解锁 · 私有题库'),
    icon:String(raw.icon||'🔒'),
    questionCount:Math.max(0,Number(raw.questionCount)||0),
    hasAiExplanation:raw.hasAiExplanation===true,
    version:Math.max(1,Number(raw.version)||1),
    lectures,
    getChapters:bank=>lectures.filter(ch=>Array.isArray(bank?.[ch.id])&&bank[ch.id].length),
    getChapterName:id=>lectures.find(ch=>String(ch.id)===String(id))?.name||'章节'+id
  };
}

export function preparePrivateBankUpload(source,bankId,fallbackName=''){
  if(!source||typeof source!=='object'||Array.isArray(source)||!Array.isArray(source.questions)||!source.questions.length)throw Error('JSON 须包含非空题目数组');
  if(source.lectures!=null&&!Array.isArray(source.lectures))throw Error('章节字段必须是数组');
  const name=String(source.name||'').trim()||String(fallbackName||'').trim();
  const category=String(source.category||'其他').trim();
  if(!name||name.length>100||category.length>60)throw Error('题库名称或分类不合法');
  const sourceLectures=Array.isArray(source.lectures)?source.lectures:[];
  if(sourceLectures.length>100||source.questions.length>10000)throw Error('章节最多 100 个，题目最多 10000 道');
  const chapterMap=new Map();
  const chapterIdByName=new Map();
  if(sourceLectures.length){
    for(const raw of sourceLectures){
      const id=Number(raw?.id),chapterName=String(raw?.name||'').trim();
      if(!Number.isSafeInteger(id)||id<=0||!chapterName||chapterName.length>120||chapterMap.has(id))throw Error('章节 ID 或名称无效、重复');
      chapterMap.set(id,chapterName);
    }
  }else{
    for(const raw of source.questions){
      const rawLectureId=Number(raw?.lectureId);
      const chapterName=String(raw?.category||'').trim()||(Number.isSafeInteger(rawLectureId)&&rawLectureId>0?'章节'+rawLectureId:'全部题目');
      if(!chapterIdByName.has(chapterName)){
        const id=chapterIdByName.size+1;
        chapterIdByName.set(chapterName,id);
        chapterMap.set(id,chapterName);
      }
    }
  }
  if(!chapterMap.size)throw Error('至少需要一个章节');
  if(chapterMap.size>100)throw Error('章节最多 100 个');
  const usedIds=new Set();
  const questions=source.questions.map((raw,index)=>{
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('第 '+(index+1)+' 题不是有效对象');
    let lectureId;
    if(!sourceLectures.length){
      const rawLectureId=Number(raw.lectureId);
      const chapterName=String(raw.category||'').trim()||(Number.isSafeInteger(rawLectureId)&&rawLectureId>0?'章节'+rawLectureId:'全部题目');
      lectureId=chapterIdByName.get(chapterName);
    }else{
      lectureId=Number(raw.lectureId);
      if(!Number.isSafeInteger(lectureId)||!chapterMap.has(lectureId)){
        const byName=[...chapterMap.entries()].find(([,chapterName])=>chapterName===String(raw.category||'').trim());
        if(byName)lectureId=byName[0];
        else if(chapterMap.size===1)lectureId=chapterMap.keys().next().value;
        else throw Error('第 '+(index+1)+' 题缺少有效章节编号，且无法按章节名称匹配');
      }
    }
    const prefix='PRV-'+bankId+'-Q';
    const providedId=String(raw.id||'');
    const id=providedId.startsWith(prefix)?providedId:'PRV-'+bankId+'-Q'+(index+1);
    if(!/^[1-9][0-9]*$/.test(id.slice(prefix.length))||usedIds.has(id))throw Error('第 '+(index+1)+' 题的编号不合法或重复：'+id);
    usedIds.add(id);
    const normalized=normalizeQuestion({...raw,category:chapterMap.get(lectureId)},index);
    const memoryKeywords=Array.isArray(raw.memoryKeywords)
      ? [...new Set(raw.memoryKeywords.filter(x=>typeof x==='string'&&x.trim()&&x.length<=100))].slice(0,20)
      : undefined;
    return {
      ...normalized,
      id,
      lectureId,
      category:chapterMap.get(lectureId),
      answerChangedAtVersion:1,
      ...(memoryKeywords?.length?{memoryKeywords}:{}),
      ...(raw.masteryEligible===false?{masteryEligible:false}:{})
    };
  });
  const lectures=[...chapterMap.entries()].map(([id,chapterName])=>({id,name:chapterName}));
  const hasAiExplanation=questions.some(q=>String(q?.explanation||'').includes('【解析由AI生成】'));
  return {
    metadata:{
      name,
      shortName:String(source.shortName||name).trim().slice(0,60),
      category,
      description:String(source.description||'').trim().slice(0,300),
      icon:String(source.icon||'🔒').trim().slice(0,16),
      questionCount:questions.length,
      hasAiExplanation
    },
    payload:{schemaVersion:1,lectures,questions,questionAliases:[]}
  };
}
export function parsePrivateBank(payload,subject){
  const meta=normalizePrivateBankMetadata(subject);
  if(!meta||!payload||payload.schemaVersion!==1||!Array.isArray(payload.lectures)||payload.lectures.length>100||!Array.isArray(payload.questions)||!payload.questions.length||payload.questions.length>10000)throw Error('私有题库格式不正确');
  const chapters=new Map(payload.lectures.map(ch=>[Number(ch?.id),String(ch?.name||'').trim()]));
  if(!chapters.size||chapters.size!==payload.lectures.length||[...chapters.values()].some(name=>!name))throw Error('私有题库章节信息不正确');
  if(meta.lectures.length&&(chapters.size!==meta.lectures.length||meta.lectures.some(ch=>chapters.get(ch.id)!==ch.name)))throw Error('私有题库章节信息与授权信息不一致');
  if(meta.questionCount&&payload.questions.length!==meta.questionCount)throw Error('私有题库题目数量与授权信息不一致');
  const idPrefix='PRV-'+meta.bankId+'-Q';
  const seen=new Set(),bank={};
  for(const [index,raw] of payload.questions.entries()){
    const idSuffix=typeof raw?.id==='string'&&raw.id.startsWith(idPrefix)?raw.id.slice(idPrefix.length):'';
    const lectureId=Number(raw?.lectureId);
    if(!/^[1-9][0-9]*$/.test(idSuffix)||seen.has(raw.id)||!chapters.has(lectureId))throw Error('私有题库包含无效或重复题目编号');
    seen.add(raw.id);
    const chapterName=chapters.get(lectureId);
    const answerChangedAtVersion=raw.answerChangedAtVersion==null?1:Number(raw.answerChangedAtVersion);
    if(!Number.isSafeInteger(answerChangedAtVersion)||answerChangedAtVersion<1||answerChangedAtVersion>meta.version)throw Error('私有题库包含无效的答案版本编号');
    const normalized=normalizeQuestion({...raw,category:chapterName},index);
    const question=withMemoryKeywords({
      ...normalized,
      explanation:normalized.explanation||'暂无解析',
      id:raw.id,
      lectureId,
      category:chapterName,
      answerChangedAtVersion,
      ...(raw.masteryEligible===false?{masteryEligible:false}:{})
    },meta.id,raw.memoryKeywords);
    (bank[lectureId]??=[]).push(question);
  }
  return bank;
}

export function privateSubjectCacheKey(userId){
  return 'qbank_private_subjects_v1:'+Number(userId);
}

export function readPrivateSubjectCache(userId,storage=globalThis.localStorage){
  const uid=Number(userId);
  if(!Number.isSafeInteger(uid)||uid<=0||!storage)return [];
  try{
    const raw=JSON.parse(storage.getItem(privateSubjectCacheKey(uid))||'[]');
    return Array.isArray(raw)?raw.map(normalizePrivateBankMetadata).filter(Boolean):[];
  }catch{return [];}
}

export function writePrivateSubjectCache(userId,subjects,storage=globalThis.localStorage){
  const uid=Number(userId);
  if(!Number.isSafeInteger(uid)||uid<=0||!storage)return;
  try{
    storage.setItem(privateSubjectCacheKey(uid),JSON.stringify(Array.isArray(subjects)?subjects:[]));
  }catch{ /* ignore */ }
}

export function mergePrivateBankSubjects(primary=[],fallback=[]){
  const primaryList=Array.isArray(primary)?primary.map(normalizePrivateBankMetadata).filter(Boolean):[];
  const fallbackList=Array.isArray(fallback)?fallback.map(normalizePrivateBankMetadata).filter(Boolean):[];
  const fallbackById=new Map();
  for(const item of fallbackList){
    const existing=fallbackById.get(item.bankId);
    if(!existing||(!existing.lectures.length&&item.lectures.length&&Number(existing.version)===Number(item.version))){
      fallbackById.set(item.bankId,item);
    }
  }
  const seen=new Set();
  const merged=[];
  for(const item of primaryList){
    if(seen.has(item.bankId))continue;
    seen.add(item.bankId);
    const fb=fallbackById.get(item.bankId);
    if(!item.lectures.length&&fb&&fb.lectures.length&&Number(fb.version)===Number(item.version)){
      merged.push(normalizePrivateBankMetadata({...item,lectures:fb.lectures})||item);
    }else{
      merged.push(item);
    }
  }
  for(const item of fallbackList){
    if(seen.has(item.bankId))continue;
    seen.add(item.bankId);
    merged.push(fallbackById.get(item.bankId)||item);
  }
  return merged;
}

export function reconcilePrivateBankSubjects(serverBanks=[],localSources=[]){
  const normalizedServer=Array.isArray(serverBanks)?serverBanks.map(normalizePrivateBankMetadata).filter(Boolean):[];
  const normalizedLocal=Array.isArray(localSources)?localSources.map(normalizePrivateBankMetadata).filter(Boolean):[];
  const serverById=new Map();
  const dedupedServer=[];
  for(const item of normalizedServer){
    if(serverById.has(item.bankId))continue;
    serverById.set(item.bankId,item);
    dedupedServer.push(item);
  }
  const lecturesByKey=new Map();
  const staleSet=new Set();
  for(const local of normalizedLocal){
    const server=serverById.get(local.bankId);
    if(!server||Number(server.version)!==Number(local.version)){
      staleSet.add(local.bankId);
      continue;
    }
    if(local.lectures.length){
      const key=local.bankId+':'+Number(local.version);
      if(!lecturesByKey.has(key))lecturesByKey.set(key,local.lectures);
    }
  }
  const banks=dedupedServer.map(item=>{
    if(item.lectures.length)return item;
    const savedLectures=lecturesByKey.get(item.bankId+':'+Number(item.version));
    if(!savedLectures?.length)return item;
    return normalizePrivateBankMetadata({...item,lectures:savedLectures})||item;
  });
  return {banks,staleBankIds:[...staleSet]};
}
