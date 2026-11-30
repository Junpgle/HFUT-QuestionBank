import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {prepareCommunityBank} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
import {parseCommunityBank} from '../hfut-quiz_cf/src/utils/communityBanks.js';
import {SUBJECTS} from '../hfut-quiz_cf/src/config/quizConfig.js';
const secret=process.env.QBANK_CORRECTION_SECRET;
if(!secret||!process.env.GH_TOKEN)throw Error('Missing job credentials');
const endpoint='https://hfut-backend.a674155783.workers.dev/api/bank-contribution-jobs';
const registryPath='hfut-quiz_cf/src/config/community-banks.json';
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
async function processJob(job){
 const branch=branchFor(job.id);
 const existing=findPR(branch);
 if(existing)return reconcile(job,existing);
 if(job.status==='review')throw Error('Review PR not found');
 const {submission}=await request({id:job.id,action:'claim'});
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
