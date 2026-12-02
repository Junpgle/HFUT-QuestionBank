// Never check out or execute code from a Fork in automatic bank previews.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {prepareCommunityBank,communityQuestionBelongs} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
const registry='hfut-quiz_cf/src/config/community-banks.json';
const bank=/^hfut-quiz_cf\/public\/(community-[a-f0-9]{32})\.json$/;
const ignored=/^(?:README\.md|docs\/[A-Za-z0-9_./-]+\.md|(?:scripts|hfut-quiz_cf\/src)\/[A-Za-z0-9_./-]+\.test\.(?:js|mjs|jsx|ts|tsx))$/;
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const git=args=>execFileSync('git',args,{encoding:'utf8',maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
const sha=s=>/^[a-f0-9]{40}$/.test(s);
const json=(ref,path)=>{
  check(/^100644 blob [a-f0-9]{40}\t/.test(git(['ls-tree',ref,'--',path])),'Not a regular JSON file');
  return JSON.parse(git(['show',ref+':'+path]));
};
const map=rows=>{
  check(Array.isArray(rows),'Invalid registry');
  const result=new Map();
  for(const row of rows){
    check(row&&/^community-[a-f0-9]{32}$/.test(row.id)&&!result.has(row.id),'Invalid registry ID');
    result.set(row.id,row);
  }
  return result;
};
export function classify(paths){
  const ids=new Set();
  for(const p of paths){
    const match=p.match(bank);
    if(match)ids.add(match[1]);
    else if(p!==registry&&!ignored.test(p))return [];
  }
  return [...ids];
}
const safeText=v=>{
  if(typeof v==='string')check(!/<\/?[a-z][^>]*>|https?:\/\/|(?:javascript|data):|!\[|\]\s*\(/i.test(v),'Embedded markup or links need review');
  else if(Array.isArray(v))v.forEach(safeText);
  else if(v&&typeof v==='object')Object.values(v).forEach(safeText);
};
export function sanitize(id,meta,rows){
  check(meta?.id===id&&meta.file===id+'.json'&&meta.schemaVersion===1&&Array.isArray(rows)&&rows.length===meta.questionCount,'Invalid metadata or count');
  const {metadata,rows:clean}=prepareCommunityBank(id.slice(10),{
    name:meta.name,category:meta.category,sourceType:meta.tags?.[0],source:meta.source,license:meta.license,
    contributor:meta.contributor==='匿名用户'?'':meta.contributor,hasRights:true,publishConsent:true,questions:rows
  });
  check(isDeepStrictEqual(meta,metadata),'Nonstandard registry metadata needs review');
  const seen=new Set();
  const output=clean.map((q,i)=>{
    const old=rows[i];
    check(communityQuestionBelongs(id,old.id)&&!seen.has(old.id)&&old.lectureId===q.lectureId,'Invalid question ID or chapter');
    seen.add(old.id);
    return {...q,id:old.id};
  });
  safeText(metadata);safeText(output);
  return {metadata,rows:output};
}
export function stage(base,head,replay=false){
  check(sha(base)&&sha(head),'Invalid SHA');
  const ancestor=git(['merge-base',base,head]).trim();
  check(sha(ancestor),'No merge base');
  const ids=classify(git(['diff','--no-renames','--name-only','-z',ancestor,head,'--']).split('\0').filter(Boolean));
  if(!ids.length)return false;
  const before=map(json(ancestor,registry)),after=map(json(head,registry)),trusted=map(JSON.parse(readFileSync(registry,'utf8')));
  for(const id of new Set([...before.keys(),...after.keys()])){
    if(!isDeepStrictEqual(before.get(id),after.get(id)))check(ids.includes(id),'Unrelated registry change');
  }
  const writes=[];
  for(const id of ids){
    const current=trusted.get(id);
    check(after.has(id),'Bank removal needs review');
    if(!replay){
      check(!current||before.has(id),'Existing bank ID conflict');
      check(!current||isDeepStrictEqual(current,before.get(id))||isDeepStrictEqual(current,after.get(id)),'Registry changed on main');
    }
    const path='hfut-quiz_cf/public/'+id+'.json';
    const clean=sanitize(id,after.get(id),json(head,path));
    trusted.set(id,clean.metadata);
    writes.push([path,clean.rows]);
  }
  for(const [path,rows] of writes)writeFileSync(path,JSON.stringify(rows,null,2)+'\n');
  writeFileSync(registry,JSON.stringify([...trusted.values()],null,2)+'\n');
  return true;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{if(!stage(process.argv[2],process.argv[3],process.argv[4]==='true'))process.exitCode=3;}
  catch(e){console.error('Bank validation:',JSON.stringify(String(e.message).slice(0,300)));process.exitCode=3;}
}
