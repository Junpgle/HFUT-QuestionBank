import {planSupplement} from './bank-supplements.mjs';
import {parseInnovationJson} from '../hfut-quiz_cf/src/utils/innovationBank.js';
import {parseMaogaiJson,parseHgdmyMaogaiJson,parseEnglishCultureJson} from '../hfut-quiz_cf/src/maogaiParser.js';
import {parseCulturalRelicsJson} from '../hfut-quiz_cf/src/utils/culturalRelics.js';
import {parseMicrofilmBank} from '../hfut-quiz_cf/src/utils/microfilmBank.js';
import {parseCourseQuizBank} from '../hfut-quiz_cf/src/utils/courseQuizBanks.js';
import {parseSmartAcademyBank} from '../hfut-quiz_cf/src/utils/smartAcademyBanks.js';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {prepareCommunityBank} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
import {parseCommunityBank} from '../hfut-quiz_cf/src/utils/communityBanks.js';
import {SUBJECTS} from '../hfut-quiz_cf/src/config/quizConfig.js';
const secret=process.env.QBANK_CORRECTION_SECRET;
if(!secret||!process.env.GH_TOKEN)throw Error('Missing job credentials');
const endpoint='https://hfut-backend.a674155783.workers.dev/api/bank-contribution-jobs';
const registryPath='hfut-quiz_cf/src/config/community-banks.json';
const supplementsPath='hfut-quiz_cf/src/config/bank-supplements.json';
const command=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024}).trim();
const git=(...args)=>command('git',args);
const gh=(...args)=>command('gh',args);
async function request(body){
 const r=await fetch(endpoint,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{Authorization:'Bearer '+secret,...(body?{'Content-Type':'application/json'}:{})},method:body?'POST':'GET',...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('Queue request failed: '+r.status+'; cf-ray='+(r.headers.get('cf-ray')||'none')+'; cf-mitigated='+(r.headers.get('cf-mitigated')||'none'));
 return r.json();
}
function branchFor(id){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid queue ID');
 return 'contribution/bank-'+id;
}
function findPR(branch){
 const items=JSON.parse(gh('pr','list','--repo','Junpgle/HFUT-QuestionBank','--base','main','--state','all','--head',branch,'--json','number,state,mergedAt,isCrossRepository,baseRefName,headRefName','--limit','10'));
 const local=items.filter(p=>!p.isCrossRepository&&p.baseRefName==='main'&&p.headRefName===branch);
 if(local.length>1)throw Error('Ambiguous contribution PR');
 return local[0]||null;
}
async function reconcile(job,pr){
 let action=pr.state==='MERGED'?'merged':pr.state==='CLOSED'?'closed':'review';
 if(action==='merged'){
  git('fetch','origin','main');
  const id='community-'+job.id;
  const registry=JSON.parse(git('show','origin/main:'+registryPath));
  const meta=registry.find(x=>x.id===id&&x.file===id+'.json');
  let valid=false;
  if(meta){try{parseCommunityBank(JSON.parse(git('show','origin/main:hfut-quiz_cf/public/'+meta.file)),meta);valid=true;}catch{}}
  if(!valid){try{const entries=JSON.parse(git('show','origin/main:'+supplementsPath));const entry=entries.find(x=>x.contributions?.some(c=>c.id===job.id&&c.count>0));if(entry){const data=JSON.parse(git('show','origin/main:hfut-quiz_cf/public/'+entry.file));valid=data.some(q=>q.contribution?.id===job.id);}}catch{}}
  if(!valid)action='closed';
 }
 await request({id:job.id,action,pr:pr.number});
 return action==='review';
}
const compact=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase();
function overlap(rows,name){
 const stems=new Set(rows.map(q=>compact(q.question))),matches=[];
 for(const subject of SUBJECTS){
  if(!/^[a-zA-Z0-9_-]+\.json$/.test(subject.file||''))continue;
  try{
   const raw=JSON.parse(readFileSync('hfut-quiz_cf/public/'+subject.file,'utf8'));
   const qs=Array.isArray(raw)?raw:Array.isArray(raw?.questions)?raw.questions:Object.values(raw||{}).filter(Array.isArray).flat();
   const existing=new Set(qs.map(q=>compact(q?.question||q?.题干||q?.stem||q?.title)).filter(Boolean));
   const count=[...stems].filter(s=>existing.has(s)).length;
   if(count||compact(name)===compact(subject.name))matches.push({id:subject.id,count,sameName:compact(name)===compact(subject.name)});
  }catch{}
 }
 return matches.sort((a,b)=>b.count-a.count).slice(0,8);
}
function parseExisting(subject){
 const raw=JSON.parse(readFileSync('hfut-quiz_cf/public/'+subject.file,'utf8'));
 if(subject.communityBank)return parseCommunityBank(raw,subject);
 if(subject.microfilmBank)return parseMicrofilmBank(raw,subject);
 if(subject.courseQuizBank)return parseCourseQuizBank(raw,subject);
 if(subject.smartAcademySlug)return parseSmartAcademyBank(raw,subject);
 if(subject.id==='innovation')return parseInnovationJson(raw);
 if(subject.id==='maogai')return parseMaogaiJson(raw);
 if(subject.id==='hgdmy-maogai')return parseHgdmyMaogaiJson(raw);
 if(subject.id==='english-culture')return parseEnglishCultureJson(raw);
 if(subject.id==='cultural-relics')return parseCulturalRelicsJson(raw);
 throw Error('Unsupported target');
}
async function processSupplement(job,submission,branch){
 git('fetch','origin','main');git('switch','--detach','origin/main');
 const subject=SUBJECTS.find(x=>x.id===submission.targetSubject);
 if(!subject){await request({id:job.id,action:'reject',note:'目标题库已下架或不存在，请重新选择。'});return false;}
 const registry=JSON.parse(readFileSync(supplementsPath,'utf8'));
 const old=registry.find(x=>x.subject===subject.id);
 const previous=old?JSON.parse(readFileSync('hfut-quiz_cf/public/'+old.file,'utf8')):[];
 const plan=planSupplement(job.id,submission,subject,parseExisting(subject),previous,old);
 const note='新增 '+plan.added+' 题；跳过重复 '+plan.duplicates.length+' 题；同题选项或答案冲突 '+plan.conflicts.length+' 题。';
 if(!plan.added){await request({id:job.id,action:'reject',note});return false;}
 const dataPath='hfut-quiz_cf/public/'+plan.metadata.file;
 const next=registry.filter(x=>x.subject!==subject.id);next.push(plan.metadata);
 const check=()=>request({id:job.id,action:'check'});
 const remote=git('ls-remote','--heads','origin','refs/heads/'+branch);
 if(remote){
  git('fetch','origin','refs/heads/'+branch);
  const data=JSON.parse(git('show','FETCH_HEAD:'+dataPath)),saved=JSON.parse(git('show','FETCH_HEAD:'+supplementsPath));
  const changed=git('diff','--name-only','origin/main...FETCH_HEAD').split('\n').sort();
  if(JSON.stringify(data)!==JSON.stringify(plan.rows)||JSON.stringify(saved.find(x=>x.subject===subject.id))!==JSON.stringify(plan.metadata)||JSON.stringify(changed)!==JSON.stringify([dataPath,supplementsPath].sort()))throw Error('Existing supplement branch differs; inspect manually');
 }else{
  git('switch','-c',branch);
  writeFileSync(supplementsPath,JSON.stringify(next,null,2)+'\n');
  writeFileSync(dataPath,JSON.stringify(plan.rows,null,2)+'\n');
  git('add','--',supplementsPath,dataPath);git('commit','-m','feat(banks): 增量补充现有题库');
  await check();git('push','origin','HEAD:refs/heads/'+branch);
 }
 const details=[note,'重复题原投稿序号：'+(plan.duplicates.join('、')||'无'),'冲突题原投稿序号：'+(plan.conflicts.join('、')||'无')].join('\n\n');
 await check();
 gh('pr','create','--repo','Junpgle/HFUT-QuestionBank','--base','main','--head',branch,'--title','feat(banks): 审核已有题库增量投稿','--body','目标：'+subject.id+'\n\n'+details+'\n\n仅追加独立增量数据，不覆盖旧题目、答案及 ID。请人工核对来源授权、答案和新增章节。');
 const created=findPR(branch);if(!created)throw Error('PR creation not confirmed');
 return reconcile(job,created);
}
async function processJob(job){
 const branch=branchFor(job.id);
 const existing=findPR(branch);
 if(existing)return reconcile(job,existing);
 if(job.status==='review')throw Error('Review PR not found');
 const {submission}=await request({id:job.id,action:'claim'});
 if(submission.targetSubject)return processSupplement(job,submission,branch);
 const {metadata,rows,report}=prepareCommunityBank(job.id,submission);
 const dataPath='hfut-quiz_cf/public/'+metadata.file;
 git('fetch','origin','main');
 git('switch','--detach','origin/main');
 const matches=overlap(rows,metadata.name);
 const registry=JSON.parse(readFileSync(registryPath,'utf8'));
 if(registry.some(x=>x.id===metadata.id))throw Error('Duplicate registry ID');
 registry.push(metadata);
 const check=()=>request({id:job.id,action:'check'});
 const remote=git('ls-remote','--heads','origin','refs/heads/'+branch);
 if(remote){
  git('fetch','origin','refs/heads/'+branch);
  const saved=JSON.parse(git('show','FETCH_HEAD:'+dataPath));
  const savedRegistry=JSON.parse(git('show','FETCH_HEAD:'+registryPath));
  const changed=git('diff','--name-only','origin/main...FETCH_HEAD').split('\n').sort();
  if(JSON.stringify(saved)!==JSON.stringify(rows)||JSON.stringify(savedRegistry.find(x=>x.id===metadata.id))!==JSON.stringify(metadata)||JSON.stringify(changed)!==JSON.stringify([registryPath,dataPath].sort()))throw Error('Existing contribution branch differs; inspect before publication');
 }else{
  git('switch','-c',branch);
  writeFileSync(registryPath,JSON.stringify(registry,null,2)+'\n');
  writeFileSync(dataPath,JSON.stringify(rows,null,2)+'\n');
  git('add','--',registryPath,dataPath);
  git('commit','-m','feat(banks): 收录社区贡献题库');
  await check();
  git('push','origin','HEAD:refs/heads/'+branch);
 }
 const body=['社区题库投稿，必须由维护者人工审核后合并。','题量：'+rows.length+'；重复题组：'+report.duplicates.length+'；缺解析：'+report.missingExplanation+'。','既有题库题干重合提示（仅按规范化题干文本比较，不保证完整）：'+(matches.length?matches.map(m=>m.id+'：'+m.count+' 题'+(m.sameName?'（同名）':'')).join('；'):'未发现明显重合。'),'来源、许可及公开署名见注册表；请核对答案、重合及公开授权。','未审核的 PR 不代表已收录。'].join('\n\n');
 await check();
 gh('pr','create','--repo','Junpgle/HFUT-QuestionBank','--base','main','--head',branch,'--title','feat(banks): 审核社区题库投稿','--body',body);
 const created=findPR(branch);if(!created)throw Error('PR creation not confirmed');
 return reconcile(job,created);
}
const {items}=await request();
if(!Array.isArray(items))throw Error('Invalid contribution queue');
let active=false;
for(const job of items.filter(x=>x.status!=='pending')){
 if(await processJob(job))active=true;
}
if(!active){
 const next=items.find(x=>x.status==='pending');
 if(next)await processJob(next);
}
