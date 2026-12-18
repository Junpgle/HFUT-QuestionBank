import {decodeCorrection,validateTypedCorrection,correctionSnapshot,isObjective,CORRECTION_TYPES} from '../hfut-quiz_cf/src/utils/correctionContract.js';
import supplements from '../hfut-quiz_cf/src/config/bank-supplements.json' with {type:'json'};
import {supplementBelongs,supplementFilename} from '../hfut-quiz_cf/src/utils/supplementIds.js';
import communityRegistry from '../hfut-quiz_cf/src/config/community-banks.json' with {type:'json'};
import {COMMUNITY_SUBJECT,communityQuestionBelongs} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
// Pure allowlisted source mapping. Never accept a filename or code from a submission.
export const files=Object.freeze({
 ...Object.fromEntries(communityRegistry.filter(m=>COMMUNITY_SUBJECT.test(m.id)&&m.file===m.id+'.json').map(m=>[m.id,m.file])),
 ...Object.fromEntries(["cql-hanzi","cql-career","cql-sociology"].map(id=>[id,id+'.json'])),
 innovation:'innovation.json', maogai:'maogai_full.json', 'hgdmy-maogai':'hgdmy-maogai.json',
 'english-culture':'english-culture.json','cultural-relics':'cultural-relics.json',microfilm:'community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9.json',
 ...Object.fromEntries(['sizheng','mayuan','jingang','xigai','xingce','gongtongti'].map(s=>['hgdmy-'+s,'hgdmy-'+s+'.json']))
});
export const bankPath=(s,id)=>{if(supplementBelongs(s,id)){const meta=supplements.find(m=>m.subject===s&&m.file===supplementFilename(s));if(!meta)throw Error('unknown supplement');return 'hfut-quiz_cf/public/'+meta.file;}if(!Object.hasOwn(files,s))throw Error('unknown subject');return 'hfut-quiz_cf/public/'+files[s];};
export function locate(data,subject,id){
 let rows,field='explanation',stem='question',getId;
 if(supplementBelongs(subject,id)){rows=data;getId=q=>q.id;}
 else if(subject==='innovation'){rows=Object.values(data).flat();getId=q=>q.id;}
 else if(subject==='maogai'){rows=data;field='解析';stem='题干';getId=q=>{const x=String(q['题目ID']||'');return x.startsWith('MG-')?x:x.startsWith('MG')?'MG-'+x.slice(2):'MG-'+x;};}
 else if(subject==='hgdmy-maogai'){rows=data.questions||data;field='analysis';stem='stem';getId=(q,i)=>q.id||'HGD-MG-'+(i+1);}
 else if(subject==='english-culture'){rows=data.questions||data;getId=(q,i)=>'ENG-CUL-'+(q.source_problem_id||(i+1));}
 else if(Object.hasOwn(files,subject)&&subject.startsWith('cql-')){rows=data;getId=q=>q.id;}
 else if(subject==='microfilm'){rows=data;getId=q=>q.id;}
 else if(Object.hasOwn(files,subject)&&communityQuestionBelongs(subject,id)){rows=data;getId=q=>q.id;}
 else if(subject==='cultural-relics'){rows=data;getId=(q,i)=>'RELICS-'+(i+1);}
 else if(Object.hasOwn(files,subject)&&subject.startsWith('hgdmy-')){rows=data;getId=q=>'HGD-'+subject.slice(6).toUpperCase()+'-'+q.id;}
 else throw Error('unknown subject');
 if(!Array.isArray(rows))throw Error('invalid bank');
 const matches=rows.filter((q,i)=>q&&!q.badAnswer&&getId(q,i)===id);
 if(matches.length!==1)throw Error('missing or ambiguous question');
 return {q:matches[0],field,stem};
}
// Translate each known source schema to the exact displayed answer representation.
// Reject unsupported or ambiguous source formats rather than guessing.
export function sourceAdapter(q,subject,id){
 const internal=Object.hasOwn(q,'rawAnswer'),cn=subject==='maogai'&&!supplementBelongs(subject,id);
 let type=q.type,options=q.options,answer=q.answer,writeAnswer,writeOptions;
 if(internal){
  writeAnswer=a=>{if(isObjective(type))q.rawAnswer=a;else q.options=[a];};
  writeOptions=a=>{q.options=a;};
  return {type,options,rawAnswer:q.rawAnswer,writeAnswer,writeOptions};
 }
 if(cn){
  const t=String(q['题型名称']||q['题型']||'');
  type=/(多选|多项)/.test(t)||t==='2'?'multiple':/(判断|是非)/.test(t)||t==='4'?'judgment':t.includes('填空')||t==='7'?'fill':'single';
  const keys=Object.keys(q['选项']||{}).sort(),a=String(q['正确答案']||'').trim();
  if(type==='judgment'){
   options=['正确','错误'];
   if(/^(对|√|TRUE|T|B)$/i.test(a))answer=[0];
   else if(/^(错|×|FALSE|F|A)$/i.test(a))answer=[1];
   else throw Error('unknown judgment encoding');
   writeAnswer=v=>{q['正确答案']=v[0]===0?'B':'A';if(Array.isArray(q['原始answer']))q['原始answer']=[...v];};
  }else if(type==='fill'){
   options=[a];answer=[0];writeAnswer=v=>{q['正确答案']=v;};
  }else{
   options=keys.map(k=>q['选项'][k]);answer=a.split('、').map(x=>keys.indexOf(x.trim())).filter(i=>i>=0);
   if(!answer.length&&Array.isArray(q['原始answer']))answer=q['原始answer'];
   if(type==='single'&&answer.length>1)type='multiple';
   writeAnswer=v=>{q['正确答案']=v.map(i=>keys[i]).join('、');if(Array.isArray(q['原始answer']))q['原始answer']=[...v];};
   writeOptions=v=>{for(const [i,k] of keys.entries())q['选项'][k]=v[i];};
  }
  return {type,options,rawAnswer:answer,writeAnswer,writeOptions};
 }
 if(type==='judge')type='judgment';if(type==='blank')type='fill';
 if(type==='judgment'){
  options=['正确','错误'];
  if(typeof answer==='boolean'){writeAnswer=v=>{q.answer=v[0]===0;};answer=[answer?0:1];}
  else if(Number.isInteger(answer)&&[0,1].includes(answer)){writeAnswer=v=>{q.answer=v[0];};answer=[answer];}
  else if(typeof answer==='string'&&/^(正确|错误|对|错|TRUE|FALSE)$/i.test(answer.trim())){writeAnswer=v=>{q.answer=v[0]===0?'正确':'错误';};answer=[/^(正确|对|TRUE)$/i.test(answer.trim())?0:1];}
  else throw Error('unknown judgment encoding');
 }else if(!isObjective(type)){
  if(!['fill','big'].includes(type)||typeof answer!=='string')throw Error('unknown answer encoding');
  const count=(String(q.question||q.stem||'').match(/\[填空\d+\]|[（(]\s*[)）]|_{3,}/g)||[]).length;
  const smart=subject.startsWith('hgdmy-')&&subject!=='hgdmy-maogai';
  options=[smart&&count===1?answer.replace(/[;；]/g,' / '):answer];answer=[0];
  writeAnswer=v=>{q.answer=smart&&count===1?v.replace(/ \/ /g,'；'):v;};
 }else{
  if(Array.isArray(answer)){writeAnswer=v=>{q.answer=v;};}
  else if(Number.isInteger(answer)&&type==='single'){writeAnswer=v=>{q.answer=v[0];};answer=[answer];}
  else if(typeof answer==='string'&&/^[A-Z](?:[^A-Z]+[A-Z])*$/i.test(answer.trim())){
   writeAnswer=v=>{q.answer=v.map(i=>String.fromCharCode(65+i)).join('、');};
   answer=answer.trim().toUpperCase().split(/[^A-Z]+/).map(x=>x.charCodeAt(0)-65);
  }else throw Error('unknown answer encoding');
  writeOptions=v=>{q.options=v;};
 }
 return {type,options,rawAnswer:answer,writeAnswer,writeOptions};
}
export function applyCorrection(data,r){
 const {q,field,stem}=locate(data,r.subject,r.question_id);
 const original=String(q[field]||'暂无解析').trim();
 if(String(q[stem]||'').trim()!==r.stem||original!==r.original||r.proposed===original)throw Error('stale baseline');
 const typed=decodeCorrection(r.proposed);
 if(typed){
  const valid=validateTypedCorrection(typed,r.stem,original);
  if(!valid||JSON.stringify(valid)!==JSON.stringify(typed)||typeof r.contributor!=='string'||!/^[\p{L}\p{N}_ -]{1,24}$/u.test(r.contributor)||!/^[-a-f0-9]{36}$/.test(r.id))throw Error('invalid typed correction');
  const a=sourceAdapter(q,r.subject,r.question_id),snapshot=correctionSnapshot(a);
  if(JSON.stringify(snapshot)!==JSON.stringify(valid.baseline))throw Error('stale answer or options');
  const c=valid.changes,old={kind:valid.kind,stem:q[stem],options:snapshot.options,answer:isObjective(snapshot.type)?snapshot.answer:snapshot.options[0],explanation:original};
  // All validation precedes mutation. Preserve original answer provenance, IDs and mastery flags.
  if(Object.hasOwn(c,'answer'))a.writeAnswer(c.answer);
  if(Object.hasOwn(c,'stem'))q[stem]=c.stem;
  if(Object.hasOwn(c,'options'))a.writeOptions(c.options);
  if(Object.hasOwn(c,'explanation'))q[field]=c.explanation;
  // Existing parsers and adoption tracking use this field; retain compatibility.
  q.explanationCorrection={id:r.id,contributor:r.contributor,kind:valid.kind};
  return old;
 }
 if(typeof r.proposed!=='string'||!r.proposed.trim()||r.proposed.length>5000||typeof r.contributor!=='string'||!/^[\p{L}\p{N}_ -]{1,24}$/u.test(r.contributor)||typeof r.id!=='string'||!/^[a-f0-9-]{36}$/.test(r.id))throw Error('invalid correction');
 q[field]=r.proposed;
 q.explanationCorrection={id:r.id,contributor:r.contributor};
 return original;
}
export function serializeBank(data,original){
 const indent=original.trim().includes('\n')?2:0;
 return JSON.stringify(data,null,indent)+(original.endsWith('\n')?'\n':'');
}
