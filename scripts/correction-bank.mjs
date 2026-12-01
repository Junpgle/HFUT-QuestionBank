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
 else if(subject==='hgdmy-maogai'){rows=data.questions||data;field='analysis';stem='stem';getId=(q,i)=>'HGD-MG-'+(i+1);}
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
export function applyCorrection(data,r){
 const {q,field,stem}=locate(data,r.subject,r.question_id);
 const original=String(q[field]||'暂无解析').trim();
 if(String(q[stem]||'').trim()!==r.stem||original!==r.original||r.proposed===original)throw Error('stale baseline');
 if(typeof r.proposed!=='string'||!r.proposed.trim()||r.proposed.length>5000||typeof r.contributor!=='string'||!r.contributor||r.contributor.length>24||typeof r.id!=='string'||!/^[a-f0-9-]{36}$/.test(r.id))throw Error('invalid correction');
 q[field]=r.proposed;
 q.explanationCorrection={id:r.id,contributor:r.contributor};
 return original;
}
export function serializeBank(data,original){
 const indent=original.trim().includes('\n')?2:0;
 return JSON.stringify(data,null,indent)+(original.endsWith('\n')?'\n':'');
}
