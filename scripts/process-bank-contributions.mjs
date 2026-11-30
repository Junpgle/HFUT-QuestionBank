import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {prepareCommunityBank} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
const secret=process.env.QBANK_CORRECTION_SECRET;
if(!secret||!process.env.GH_TOKEN)throw Error('Missing job credentials');
const endpoint='https://hfut-backend.a674155783.workers.dev/api/bank-contribution-jobs';
const registryPath='hfut-quiz_cf/src/config/community-banks.json';
const command=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const git=(...args)=>command('git',args);
const gh=(...args)=>command('gh',args);
async function request(body){
 const r=await fetch(endpoint,{redirect:'error',headers:{Authorization:'Bearer '+secret,...(body?{'Content-Type':'application/json'}:{})},method:body?'POST':'GET',...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('Queue request failed: '+r.status);
 return r.json();
}
function branchFor(id){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid queue ID');
 return 'contribution/bank-'+id;
}
function findPR(branch){
 const items=JSON.parse(gh('pr','list','--repo','Junpgle/HFUT-QuestionBank','--state','all','--head',branch,'--json','number,state,mergedAt','--limit','5'));
 return items[0]||null;
}
async function reconcile(job,pr){
 const action=pr.mergedAt||pr.state==='MERGED'?'merged':pr.state==='CLOSED'?'closed':'review';
 await request({id:job.id,action,pr:pr.number});
 return action==='review';
}
const {items}=await request();
let active=false;
const jobs=items.some(x=>x.status!=='pending')?items.filter(x=>x.status!=='pending'):items.filter(x=>x.status==='pending').slice(0,1);
for(const job of jobs){
 const branch=branchFor(job.id),pr=findPR(branch);
 if(pr){if(await reconcile(job,pr))active=true;continue;}
 if(job.status==='review')throw Error('Review PR not found');
 active=true;
 const {submission}=await request({id:job.id,action:'claim'});
 const {metadata,rows,report}=prepareCommunityBank(job.id,submission);
 // 固定文件路径，用户数据绝不拼接 shell 或文件名。
 const dataPath='hfut-quiz_cf/public/'+metadata.file;
 git('fetch','origin','main');
 const remote=git('ls-remote','--heads','origin','refs/heads/'+branch);
 if(!remote){
  git('checkout','-B',branch,'origin/main');
  const registry=JSON.parse(readFileSync(registryPath,'utf8'));
  if(registry.some(x=>x.id===metadata.id))throw Error('Duplicate registry ID');
  registry.push(metadata);
  writeFileSync(registryPath,JSON.stringify(registry,null,2)+'\n');
  writeFileSync(dataPath,JSON.stringify(rows,null,2)+'\n');
  git('add','--',registryPath,dataPath);
  git('commit','-m','feat(banks): 收录社区贡献题库');
  // 再确认投稿仍可处理，减少注销或撤回后发布的竞态。
  await request({id:job.id,action:'claim'});
  git('push','origin','HEAD:refs/heads/'+branch);
 }
 const body=['社区题库投稿，必须由维护者人工审核后合并。','题量：'+rows.length+'；重复题组：'+report.duplicates.length+'；缺解析：'+report.missingExplanation+'。','来源、许可及公开署名见注册表；请核对答案、现有题库重合及公开授权。','未审核的 PR 不代表已收录。'].join('\n\n');
 gh('pr','create','--repo','Junpgle/HFUT-QuestionBank','--base','main','--head',branch,'--title','feat(banks): 审核社区题库投稿','--body',body);
 const created=findPR(branch);if(!created)throw Error('PR creation not confirmed');
 await reconcile(job,created);
}
if(!active){
 const next=items.find(x=>x.status==='pending');
 if(next){
  // 下一轮从 processing 恢复；不一次生成多个竞争注册表的 PR。
  await request({id:next.id,action:'claim'});
  process.stdout.write('已领取一份投稿，下次运行生成审核 PR。\n');
 }
}
