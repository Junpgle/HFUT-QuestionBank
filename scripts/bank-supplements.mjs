import {validateSubmission} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
import {isContributionTarget,supplementFilename,supplementBelongs} from '../hfut-quiz_cf/src/utils/supplementIds.js';
const compact=s=>String(s??'').normalize('NFKC').replace(/\s+/g,'').toLowerCase();
const stemKey=q=>JSON.stringify([q.type,compact(q.question)]);
function signature(q){
 const options=Array.isArray(q.options)?q.options.map(compact):[];
 const answer=Array.isArray(q.rawAnswer)&&q.rawAnswer.length&&q.rawAnswer.every(i=>Number.isInteger(i)&&i>=0&&i<options.length)?q.rawAnswer.map(i=>options[i]).sort():null;
 return {options:JSON.stringify(options.sort()),answer:answer?JSON.stringify(answer):null};
}
export function planSupplement(jobId,submission,subject,baseBank,oldRows=[],oldMeta=null){
 if(!/^[a-f0-9]{32}$/.test(jobId)||!isContributionTarget(subject?.id))throw Error('Invalid target or job ID');
 const {submission:s,report}=validateSubmission(submission);
 if(s.targetSubject!==subject.id)throw Error('Target mismatch');
 if(oldMeta&&oldMeta.subject!==subject.id)throw Error('Registry target mismatch');
 if(!Array.isArray(oldRows)||oldRows.length!==(oldMeta?.count||0)||oldRows.some(q=>!supplementBelongs(subject.id,q.id)))throw Error('Invalid previous supplement data');
 if(oldMeta?.contributions.some(c=>c.id===jobId))throw Error('Contribution already adopted');
 const chapters=[...(subject.lectures||subject.chapters||[])],addedChapters=[...(oldMeta?.lectures||[])];
 const byStem=new Map();
 const remember=q=>{const key=stemKey(q);if(!byStem.has(key))byStem.set(key,[]);byStem.get(key).push(signature(q));};
 for(const q of [...Object.values(baseBank).flat(),...oldRows])remember(q);
 const rows=[],duplicates=[],conflicts=[];
 for(const [i,q] of s.questions.entries()){
  const old=byStem.get(stemKey(q))||[],sig=signature(q);
  if(old.length){
   // 同题干可能对应多套合法选项；仅比较相同选项组的答案，避免完全相同题被其他变体误判。
   const sameOptions=old.filter(x=>x.options===sig.options);
   if(sameOptions.length&&sameOptions.every(x=>x.answer&&x.answer===sig.answer))duplicates.push(i+1);
   else conflicts.push(i+1);
   continue;
  }
  let chapter=chapters.find(ch=>compact(ch.name)===compact(q.category))||addedChapters.find(ch=>compact(ch.name)===compact(q.category));
  if(!chapter){
   const id=Math.max(999,...chapters.map(ch=>Number(ch.id)||0),...addedChapters.map(ch=>Number(ch.id)||0))+1;
   chapter={id,name:q.category};addedChapters.push(chapter);
  }
  const id='SUP-'+subject.id+'-'+jobId+'-Q'+(i+1);
  rows.push({...q,id,lectureId:chapter.id,category:chapter.name,explanation:q.explanation||'暂无解析',contribution:{id:jobId,contributor:s.contributor||'匿名用户'}});
  remember(q);
 }
 const allRows=[...oldRows,...rows];
 const metadata={subject:subject.id,file:supplementFilename(subject.id),count:allRows.length,lectures:addedChapters,contributions:[...(oldMeta?.contributions||[]),{id:jobId,contributor:s.contributor||'匿名用户',source:s.source,license:s.license,count:rows.length}]};
 return {metadata,rows:allRows,added:rows.length,duplicates,conflicts,report};
}
