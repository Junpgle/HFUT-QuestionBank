import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {appendCommunityContributors,appendSourceAuthors,collectReleaseContributors,collectReleaseSourceAuthors} from './release-contributors.mjs';

const BANKS_PATH='hfut-quiz_cf/src/config/community-banks.json';
const SUPPLEMENTS_PATH='hfut-quiz_cf/src/config/bank-supplements.json';
const COURSE_BANKS_PATH='hfut-quiz_cf/src/utils/courseQuizBanks.js';
const SMART_BANKS_PATH='hfut-quiz_cf/src/utils/smartAcademyBanks.js';

export function releaseVersion(tag){
 const match=typeof tag==='string'&&tag.match(/^v?(\d+\.\d+\.\d+)$/);
 return match?.[1]||'';
}

function replaceChangelogSection(changelog,tag,heading,names,description){
 const version=releaseVersion(tag);
 if(!version||!names?.length)return changelog;
 const lines=String(changelog||'').split(/\r?\n/);
 const start=lines.findIndex(line=>line.startsWith('## ['+version+']')||line.startsWith('## '+version+' ('));
 if(start<0)return changelog;
 let end=lines.findIndex((line,index)=>index>start&&/^## (?:\[?\d+\.\d+\.\d+\b|Changelog\s*$)/.test(line));
 if(end<0)end=lines.length;
 const block=lines.slice(start,end);
 const existing=block.findIndex(line=>line.trim()===heading);
 if(existing>=0){
  let removeEnd=block.findIndex((line,index)=>index>existing&&/^###? /.test(line));
  if(removeEnd<0)removeEnd=block.length;
  block.splice(existing,removeEnd-existing);
 }
 while(block.length&&block.at(-1)==='')block.pop();
 const clean=[...new Set(names.map(x=>String(x||'').trim()).filter(Boolean))];
 if(!clean.length)return changelog;
 block.push('',heading,'',description,'',...clean.map(name=>'- '+name),'');
 lines.splice(start,end-start,...block);
 return lines.join('\n');
}

export function appendChangelogContributors(changelog,tag,contributors){
 return replaceChangelogSection(
  changelog,tag,'### 社区贡献者',contributors,
  '感谢以下贡献者为本次版本的题库建设提供支持：'
 );
}

export function appendChangelogSourceAuthors(changelog,tag,sourceAuthors){
 return replaceChangelogSection(
  changelog,tag,'### 题库来源作者',sourceAuthors,
  '本版本所涉及的上游题库来源作者（不代表其参与 Qbank 后续代码或解析维护）：'
 );
}

export function parseSourceModule(raw,exportName){
 const marker='export const '+exportName+'=';
 const declaration=raw.indexOf(marker);
 if(declaration<0)return [];
 const open=raw.indexOf('[',declaration);
 const mappedEnd=raw.indexOf('].map(',open);
 const lineEnd=raw.indexOf('\n];',open);
 const close=mappedEnd>=0?mappedEnd:(lineEnd>=0?lineEnd+1:-1);
 if(open<0||close<0)return [];
 let banks;
 try{banks=JSON.parse(raw.slice(open,close+1));}catch{return [];}
 const sourceMatch=raw.match(/^\/\/ Source:\s*([^/\s]+)\/HFUT-CS-Online/m);
 const defaultAuthor=sourceMatch?.[1]||'';
 return Array.isArray(banks)?banks.map(bank=>({...bank,sourceAuthor:bank.sourceAuthor||defaultAuthor})): [];
}

function gitSnapshot(ref,path,runner=execFileSync){
 if(!ref)return [];
 try{
  const raw=runner('git',['show',ref+':'+path],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
  if(path===COURSE_BANKS_PATH)return parseSourceModule(raw,'COURSE_QUIZ_BANKS');
  if(path===SMART_BANKS_PATH)return parseSourceModule(raw,'SMART_ACADEMY_BANKS');
  const value=JSON.parse(raw);
  return Array.isArray(value)?value:[];
 }catch{return [];}
}

function stripMisplacedContributorSections(changelog){
 const lines=String(changelog||'').split(/\r?\n/);
 const marker=lines.findIndex(line=>line.trim()==='## Changelog');
 if(marker<0)return changelog;
 const head=lines.slice(0,marker+1),tail=lines.slice(marker+1);
 for(let i=tail.length-1;i>=0;i--){
  if(!['### 社区贡献者','### 题库来源作者'].includes(tail[i].trim()))continue;
  let end=tail.findIndex((line,index)=>index>i&&/^#{2,3} /.test(line));
  if(end<0)end=tail.length;
  tail.splice(i,end-i);
 }
 return [...head,...tail].join('\n');
}

export function backfillReleaseContributors({releases,readSnapshot=gitSnapshot,changelog=''}={}){
 if(!Array.isArray(releases))throw Error('GitHub releases must be an array');
 const ordered=releases.filter(r=>r&&!r.draft&&!r.prerelease&&releaseVersion(r.tag_name))
  .sort((a,b)=>new Date(a.published_at||a.created_at||0)-new Date(b.published_at||b.created_at||0));
 const updates=[];
 let nextChangelog=stripMisplacedContributorSections(changelog);
 for(let i=0;i<ordered.length;i++){
  const current=ordered[i],previous=ordered[i-1];
  const read=(tag,path)=>readSnapshot(tag,path);
  const contributors=collectReleaseContributors({
   previousBanks:read(previous?.tag_name,BANKS_PATH),
   currentBanks:read(current.tag_name,BANKS_PATH),
   previousSupplements:read(previous?.tag_name,SUPPLEMENTS_PATH),
   currentSupplements:read(current.tag_name,SUPPLEMENTS_PATH)
  });
  const sourceAuthors=collectReleaseSourceAuthors({
   previousCourseBanks:read(previous?.tag_name,COURSE_BANKS_PATH),
   currentCourseBanks:read(current.tag_name,COURSE_BANKS_PATH),
   previousSmartAcademyBanks:read(previous?.tag_name,SMART_BANKS_PATH),
   currentSmartAcademyBanks:read(current.tag_name,SMART_BANKS_PATH)
  });
  if(!contributors.length&&!sourceAuthors.length)continue;
  let body=appendCommunityContributors(current.body||'',contributors);
  body=appendSourceAuthors(body,sourceAuthors);
  if(body!==(current.body||''))updates.push({tag:current.tag_name,contributors,sourceAuthors,body});
  nextChangelog=appendChangelogContributors(nextChangelog,current.tag_name,contributors);
  nextChangelog=appendChangelogSourceAuthors(nextChangelog,current.tag_name,sourceAuthors);
 }
 return {updates,changelog:nextChangelog};
}

function main(args){
 if(args.length!==3)throw Error('Usage: node backfill-release-contributors.mjs releases.json CHANGELOG.md output.json');
 const [releasesPath,changelogPath,outputPath]=args;
 const releases=JSON.parse(readFileSync(releasesPath,'utf8'));
 const changelog=readFileSync(changelogPath,'utf8');
 const result=backfillReleaseContributors({releases,changelog});
 writeFileSync(outputPath,JSON.stringify(result,null,2)+'\n');
 console.log('Historical release notes to update: '+result.updates.length);
 for(const item of result.updates){
  const labels=[...(item.contributors||[]),...(item.sourceAuthors||[])];
  console.log(item.tag+': '+labels.join(', '));
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main(process.argv.slice(2));
