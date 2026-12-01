import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {appendCommunityContributors,collectReleaseContributors} from './release-contributors.mjs';

const BANKS_PATH='hfut-quiz_cf/src/config/community-banks.json';
const SUPPLEMENTS_PATH='hfut-quiz_cf/src/config/bank-supplements.json';

export function releaseVersion(tag){
 const match=typeof tag==='string'&&tag.match(/^v?(\d+\.\d+\.\d+)$/);
 return match?.[1]||'';
}

export function appendChangelogContributors(changelog,tag,contributors){
 const version=releaseVersion(tag);
 if(!version||!contributors?.length)return changelog;
 const lines=String(changelog||'').split(/\r?\n/);
 const start=lines.findIndex(line=>line.startsWith('## ['+version+']'));
 if(start<0)return changelog;
 let end=lines.findIndex((line,index)=>index>start&&/^## \[/.test(line));
 if(end<0)end=lines.length;
 const block=lines.slice(start,end);
 const existing=block.findIndex(line=>line.trim()==='### 社区贡献者');
 if(existing>=0){
  let removeEnd=block.findIndex((line,index)=>index>existing&&/^###? /.test(line));
  if(removeEnd<0)removeEnd=block.length;
  block.splice(existing,removeEnd-existing);
 }
 while(block.length&&block.at(-1)==='')block.pop();
 const names=[...new Set(contributors.map(x=>String(x||'').trim()).filter(Boolean))];
 if(!names.length)return changelog;
 block.push('','### 社区贡献者','','感谢以下贡献者为本次版本的题库建设提供支持：','',...names.map(name=>'- '+name),'');
 lines.splice(start,end-start,...block);
 return lines.join('\n');
}

function gitSnapshot(ref,path,runner=execFileSync){
 if(!ref)return [];
 try{
  const raw=runner('git',['show',ref+':'+path],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
  const value=JSON.parse(raw);
  return Array.isArray(value)?value:[];
 }catch{return [];}
}

export function backfillReleaseContributors({releases,readSnapshot=gitSnapshot,changelog=''}={}){
 if(!Array.isArray(releases))throw Error('GitHub releases must be an array');
 const ordered=releases.filter(r=>r&&!r.draft&&!r.prerelease&&releaseVersion(r.tag_name))
  .sort((a,b)=>new Date(a.published_at||a.created_at||0)-new Date(b.published_at||b.created_at||0));
 const updates=[];
 let nextChangelog=changelog;
 for(let i=0;i<ordered.length;i++){
  const current=ordered[i],previous=ordered[i-1];
  const read=(tag,path)=>readSnapshot(tag,path);
  const contributors=collectReleaseContributors({
   previousBanks:read(previous?.tag_name,BANKS_PATH),
   currentBanks:read(current.tag_name,BANKS_PATH),
   previousSupplements:read(previous?.tag_name,SUPPLEMENTS_PATH),
   currentSupplements:read(current.tag_name,SUPPLEMENTS_PATH)
  });
  if(!contributors.length)continue;
  const body=appendCommunityContributors(current.body||'',contributors);
  if(body!==(current.body||''))updates.push({tag:current.tag_name,contributors,body});
  nextChangelog=appendChangelogContributors(nextChangelog,current.tag_name,contributors);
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
 for(const item of result.updates)console.log(item.tag+': '+item.contributors.join(', '));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main(process.argv.slice(2));
