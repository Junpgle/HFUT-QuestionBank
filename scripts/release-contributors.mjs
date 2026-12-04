import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const anonymousNames=new Set(['匿名','匿名用户','anonymous','anonymous user']);

function contributorName(value){
 if(typeof value!=='string')return '';
 const name=value.trim();
 if(!name||anonymousNames.has(name.toLocaleLowerCase()))return '';
 return name;
}
function contributionKey(item){
 if(item?.id!==undefined&&item?.id!==null)return 'id:'+item.id;
 if(item?.issue!==undefined&&item?.issue!==null)return 'issue:'+item.issue;
 return '';
}
function hasQuestions(item){
 const count=Number(item?.added??item?.count??0);
 return Number.isFinite(count)&&count>0;
}
function appendName(names,seen,value){
 const name=contributorName(value);
 if(!name)return;
 const key=name.normalize('NFKC').toLocaleLowerCase();
 if(seen.has(key))return;
 seen.add(key);names.push(name);
}
function appendNewContributionNames(names,seen,previous,current){
 const previousKeys=new Set((previous?.contributions||[]).map(contributionKey).filter(Boolean));
 for(const item of current?.contributions||[]){
  const key=contributionKey(item);
  if((!key||!previousKeys.has(key))&&hasQuestions(item))appendName(names,seen,item.contributor);
 }
}

/**
 * Collects only contributors whose question-bank content was newly adopted
 * between two releases. GitHub issue authors are deliberately not consulted:
 * the public attribution stored in the bank registry is the source of truth.
 */
export function collectReleaseContributors({
 previousBanks=[],currentBanks=[],previousSupplements=[],currentSupplements=[]
}={}){
 const names=[],seen=new Set();
 const oldBanks=new Map(previousBanks.filter(x=>x?.id).map(x=>[x.id,x]));
 for(const bank of currentBanks){
  const previous=oldBanks.get(bank?.id);
  if(!previous){
   if(Number(bank?.questionCount)>0)appendName(names,seen,bank?.contributor);
   appendNewContributionNames(names,seen,null,bank);
  }else{
   appendNewContributionNames(names,seen,previous,bank);
  }
 }
 const oldSupplements=new Map(previousSupplements.filter(x=>x?.subject).map(x=>[x.subject,x]));
 for(const supplement of currentSupplements){
  appendNewContributionNames(names,seen,oldSupplements.get(supplement?.subject),supplement);
 }
 return names;
}

export function appendCommunityContributors(body,contributors){
 const lines=String(body||'').split(/\r?\n/);
 const start=lines.findIndex(line=>line.trim()==='### 社区贡献者');
 if(start>=0){
  let end=lines.findIndex((line,index)=>index>start&&/^#{2,3} /.test(line));
  if(end<0)end=lines.length;
  lines.splice(start,end-start);
 }
 const base=lines.join('\n').trim();
 const names=[],seen=new Set();
 for(const value of contributors||[])appendName(names,seen,value);
 if(!names.length)return base;
 const section=[
  '### 社区贡献者',
  '',
  '感谢以下贡献者为本次版本的题库建设提供支持：',
  '',
  ...names.map(name=>'- '+name)
 ].join('\n');
 return [base,section].filter(Boolean).join('\n\n');
}

const ignoredSourceAuthors=new Set(['excel 导入','学习通','用户提供的超星学习通练习页','unknown']);

function sourceAuthorName(value){
 const name=contributorName(value);
 if(!name||ignoredSourceAuthors.has(name.normalize('NFKC').toLocaleLowerCase()))return '';
 return name;
}

/**
 * Collects upstream authors only when a source bank first enters the release
 * history. Later Qbank-only edits (such as AI explanations) are not attributed
 * to the upstream author.
 */
export function collectReleaseSourceAuthors({
 previousCourseBanks=[],currentCourseBanks=[],previousSmartAcademyBanks=[],currentSmartAcademyBanks=[]
}={}){
 const names=[],seen=new Set();
 const appendNewBanks=(previous,current,defaultAuthor='')=>{
  const oldBanks=new Map(previous.filter(x=>x?.id).map(x=>[x.id,x]));
  for(const bank of current){
   if(!bank?.id||Number(bank.questionCount)<=0)continue;
   const prior=oldBanks.get(bank.id);
   if(prior&&(!bank.revisionSource||prior.revisionSource===bank.revisionSource))continue;
   const authors=Array.isArray(bank.sourceAuthors)?bank.sourceAuthors:[bank.sourceAuthor||defaultAuthor];
   for(const raw of authors){
    const author=sourceAuthorName(raw);if(!author)continue;
    const key=author.normalize('NFKC').toLocaleLowerCase();if(seen.has(key))continue;
    seen.add(key);names.push(author);
   }
  }
 };
 appendNewBanks(previousCourseBanks,currentCourseBanks);
 appendNewBanks(previousSmartAcademyBanks,currentSmartAcademyBanks,'SaltGardenia');
 return names;
}

export function appendSourceAuthors(body,sourceAuthors){
 const names=[...new Set((sourceAuthors||[]).map(sourceAuthorName).filter(Boolean))];
 if(!names.length)return String(body||'').trim();
 const lines=String(body||'').split(/\r?\n/);
 const start=lines.findIndex(line=>line.trim()==='### 题库来源作者');
 if(start>=0){
  let end=lines.findIndex((line,index)=>index>start&&/^#{2,3} /.test(line));
  if(end<0)end=lines.length;
  lines.splice(start,end-start);
 }
 const base=lines.join('\n').trim();
 const section=[
  '### 题库来源作者',
  '',
  '以下账号提供了本项目所收录题库的上游原始内容；Qbank 后续转换、解析与维护另行负责：',
  '',
  ...names.map(name=>'- '+name)
 ].join('\n');
 return [base,section].filter(Boolean).join('\n\n');
}

function readJson(path){
 const value=JSON.parse(readFileSync(path,'utf8'));
 if(!Array.isArray(value))throw Error('Expected a JSON array: '+path);
 return value;
}
function main(args){
 if(args.length!==6)throw Error('Usage: node release-contributors.mjs previous-banks current-banks previous-supplements current-supplements release-body output');
 const [previousBanks,currentBanks,previousSupplements,currentSupplements,bodyPath,outputPath]=args;
 const contributors=collectReleaseContributors({
  previousBanks:readJson(previousBanks),
  currentBanks:readJson(currentBanks),
  previousSupplements:readJson(previousSupplements),
  currentSupplements:readJson(currentSupplements)
 });
 const notes=appendCommunityContributors(readFileSync(bodyPath,'utf8'),contributors);
 writeFileSync(outputPath,notes+'\n');
 console.log(contributors.length
  ? 'Release contributors: '+contributors.join(', ')
  : 'No public community contributors were added in this release.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main(process.argv.slice(2));
