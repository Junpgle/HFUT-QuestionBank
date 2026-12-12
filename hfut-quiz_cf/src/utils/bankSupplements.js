import registry from '../config/bank-supplements.json' with {type:'json'};
import {supplementBelongs,supplementSubject,supplementFilename} from './supplementIds.js';
import {normalizeQuestion} from './communityBankContract.js';
import {withMemoryKeywords} from './deriveMemoryKeywords.js';

export function withBankSupplements(subject,entries=registry){
 const meta=entries.find(x=>x.subject===subject.id);
 if(!meta)return subject;
 const base=subject.lectures||subject.chapters||[];
 const chapters=[...base,...meta.lectures.filter(ch=>!base.some(x=>x.id===ch.id))];
 return {...subject,supplement:meta,supplementCount:meta.count,lectures:chapters,
  getChapters:bank=>chapters.filter(ch=>bank[ch.id]?.length),
  getChapterName:id=>chapters.find(ch=>String(ch.id)===String(id))?.name||'章节'+id};
}
export function stripSupplementRows(bank){
 if(!bank)return bank;
 return Object.fromEntries(Object.entries(bank).map(([id,qs])=>[id,Array.isArray(qs)?qs.filter(q=>!supplementSubject(q?.id)):[]]).filter(([,qs])=>qs.length));
}
export function completeSupplements(bank,subject){
 const rows=Object.values(bank||{}).flat().filter(q=>supplementSubject(q?.id));
 return rows.length===(subject.supplementCount||0)&&new Set(rows.map(q=>q.id)).size===rows.length&&rows.every(q=>supplementBelongs(subject.id,q.id));
}
export function mergeSupplementRows(base,raw,subject){
 const meta=subject.supplement;
 if(!meta||meta.file!==supplementFilename(subject.id)||!Array.isArray(raw)||raw.length!==meta.count)throw Error('增量题库格式或题量不正确');
 const result=Object.fromEntries(Object.entries(base).map(([k,qs])=>[k,[...qs]]));
 const ids=new Set(Object.values(result).flat().map(q=>q.id));
 for(const [i,q] of raw.entries()){
  if(!supplementBelongs(subject.id,q?.id)||ids.has(q.id))throw Error('增量题目 ID 无效或重复');
  const chapter=subject.lectures.find(ch=>ch.id===q.lectureId);
  if(!chapter||chapter.name!==q.category)throw Error('增量章节无效');
  ids.add(q.id);
  const clean=normalizeQuestion(q,i);
  (result[chapter.id]??=[]).push(withMemoryKeywords({...clean,id:q.id,lectureId:chapter.id,explanation:clean.explanation||'暂无解析',contribution:q.contribution,...(q.explanationCorrection?{explanationCorrection:q.explanationCorrection}:{})},subject.id,q.explanationCorrection ? undefined : q.memoryKeywords));
 }
 return result;
}
export async function loadBankSupplements(base,subject,revision,cache='no-cache',signal){
 if(!subject.supplement)return base;
 const r=await fetch('/'+subject.supplement.file+'?revision='+revision,{cache,signal});
 if(!r.ok)throw Error('增量题库加载失败：HTTP '+r.status);
 return mergeSupplementRows(base,await r.json(),subject);
}
