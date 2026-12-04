import registry from '../config/community-banks.json' with {type:'json'};
import {COMMUNITY_SUBJECT,communityQuestionBelongs,normalizeQuestion} from './communityBankContract.js';
import {withMemoryKeywords} from './deriveMemoryKeywords.js';
import {parseMicrofilmBank} from './microfilmBank.js';

export const COMMUNITY_BANKS=registry.map(meta=>({
 ...meta,id:meta.legacySubjectId||meta.id,communityRegistryId:meta.id,communityBank:true,
 getChapters:bank=>meta.lectures.filter(ch=>bank[ch.id]?.length),
 getChapterName:id=>meta.lectures.find(ch=>ch.id===id)?.name||'章节'+id
}));
export function parseCommunityBank(raw,subject){
 if(subject?.microfilmBank===true&&(subject.id==='microfilm'||subject.legacySubjectId==='microfilm')){
  if(!Array.isArray(raw)||raw.length!==subject.questionCount)throw Error('历史社区微电影题库格式或题量不正确');
  return parseMicrofilmBank(raw);
 }
 if(!COMMUNITY_SUBJECT.test(subject?.id||'')||!Array.isArray(raw)||raw.length!==subject.questionCount)throw Error('社区题库格式或题量不正确');
 const ids=new Set(),bank={};
 for(const [i,q] of raw.entries()){
  if(!communityQuestionBelongs(subject.id,q?.id)||ids.has(q.id))throw Error('无效或重复的题目 ID');
  const chapter=subject.lectures.find(ch=>ch.id===q.lectureId);
  if(!chapter||chapter.name!==q.category)throw Error('题目章节不匹配');
  ids.add(q.id);
  const clean=normalizeQuestion(q,i);
  (bank[chapter.id]??=[]).push(withMemoryKeywords({...clean,id:q.id,lectureId:chapter.id,explanation:clean.explanation||'暂无解析',...(q.explanationCorrection?{explanationCorrection:q.explanationCorrection}:{})},subject.id,q.explanationCorrection ? undefined : q.memoryKeywords));
 }
 return bank;
}
