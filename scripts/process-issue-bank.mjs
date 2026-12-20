import {bankContributionTitle} from './bank-contribution-title.mjs';
import {planSupplement} from './bank-supplements.mjs';
import {parseExisting} from './bank-source.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {parseIssue,downloadAttachment,parseAttachment,prepareNewIssueBank,issueBankId} from './issue-bank.mjs';
import {parseCommunityBank} from '../hfut-quiz_cf/src/utils/communityBanks.js';
import {mergeSupplementRows,withBankSupplements} from '../hfut-quiz_cf/src/utils/bankSupplements.js';
import {SUBJECTS} from '../hfut-quiz_cf/src/config/quizConfig.js';
const repo='Junpgle/HFUT-QuestionBank',registryPath='hfut-quiz_cf/src/config/community-banks.json';
const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
const issue=event.issue;
if(process.env.GITHUB_REPOSITORY!==repo||!issue||issue.state!=='open'||issue.pull_request||!Number.isSafeInteger(issue.number)||issue.number<1)process.exit(0);
if(!/^\[(题库投稿|题库增量)\]/.test(issue.title||''))process.exit(0);
const number=issue.number,branch='contribution/issue-'+number;
const run=(cmd,args,env=process.env)=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024,env}).trim();
const git=(...a)=>run('git',a);
const gh=(...a)=>run('gh',a);
const comment=body=>run('gh',['issue','comment',String(number),'--repo',repo,'--body',body],{...process.env,GH_TOKEN:process.env.ISSUE_TOKEN});
const find=()=>JSON.parse(gh('pr','list','--repo',repo,'--base','main','--head',branch,'--state','all','--limit','10','--json','number,state,url,isCrossRepository,headRefName')).find(x=>!x.isCrossRepository&&x.headRefName===branch);
const active=()=>JSON.parse(gh('pr','list','--repo',repo,'--base','main','--state','open','--limit','100','--json','headRefName,body')).filter(p=>p.headRefName.startsWith('contribution/issue-'));
const normalize=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase();
async function main(){
 const current=JSON.parse(run('gh',['issue','view',String(number),'--repo',repo,'--json','state,title,body'],{...process.env,GH_TOKEN:process.env.ISSUE_TOKEN}));
 if(current.state!=='OPEN'||current.title!==issue.title||current.body.trim()!==(issue.body||'').trim())return;
 if(!process.env.GH_TOKEN){comment('题库机器人暂未配置发布凭据，维护者可手动审核此投稿。');return;}
 const old=find();
 if(old){console.log('已有投稿 PR #'+old.number);return;}
 const open=active();
 const author=Number(issue.user?.id);
 if(open.length>=5||open.some(p=>p.body.includes('<!-- qbank-author:'+author+' -->'))){
  comment('当前待审核投稿较多，或你已有一份待审核投稿。请在审核结束后编辑本 Issue 重试。');return;
 }
 let form,questions,prepared,registry,dataPath,writeRegistryPath=registryPath,overlap=[],targetName='';
 try{
  form=parseIssue(issue);
  questions=parseAttachment(await downloadAttachment(form.url),form.filename);
  registry=JSON.parse(readFileSync(registryPath,'utf8'));
  if(form.mode==='append'){
   const targets=SUBJECTS.filter(s=>[s.id,s.name,s.shortName].some(v=>v&&normalize(v)===normalize(form.name)));
   if(targets.length!==1)throw Error('目标题库未找到或存在歧义，请填写网站科目 ID 或完整名称');
   const target=targets[0];targetName=target.name;
   writeRegistryPath='hfut-quiz_cf/src/config/bank-supplements.json';
   registry=JSON.parse(readFileSync(writeRegistryPath,'utf8'));
   const meta=registry.find(x=>x.subject===target.id);
   const existing=meta?JSON.parse(readFileSync('hfut-quiz_cf/public/'+meta.file,'utf8')):[];
   const base=parseExisting(target);
   const plan=planSupplement(issueBankId(number),{...form,name:target.name,category:target.category,targetSubject:target.id,questions},target,base,existing,meta);
   if(!plan.added){const conflict=plan.conflicts.length?'\n\n冲突原投稿序号（从 1 开始）：'+plan.conflicts.slice(0,50).join('、')+(plan.conflicts.length>50?' 等':'')+'。同题干选项或答案不一致，请核对后编辑原 Issue。':'\n\n所有题目已存在，无需重复投稿。';comment('未发现可追加题目：重复 '+plan.duplicates.length+' 题，冲突 '+plan.conflicts.length+' 题。'+conflict);return;}
   dataPath='hfut-quiz_cf/public/'+plan.metadata.file;
   registry=registry.filter(x=>x.subject!==target.id);registry.push(plan.metadata);
   mergeSupplementRows(base,plan.rows,withBankSupplements(target,registry));
   prepared={metadata:plan.metadata,rows:plan.rows,report:{...plan.report,skipped:plan.duplicates.length,added:plan.added,conflictSkipped:plan.conflicts.length,conflictIndices:plan.conflicts}};
  }else{
   prepared=prepareNewIssueBank(number,form,questions);
   if(registry.some(x=>x.id===prepared.metadata.id))throw Error('此 Issue 已被收录');
   if(SUBJECTS.some(s=>[s.name,s.shortName].some(v=>v&&normalize(v)===normalize(form.name))))throw Error('已有同名题库，请改用增量投稿模板');
   const stems=new Set(prepared.rows.map(q=>normalize(q.question)));
   for(const s of SUBJECTS){
    if(!/^[\w-]+\.json$/.test(s.file||''))continue;
    try{const raw=JSON.parse(readFileSync('hfut-quiz_cf/public/'+s.file,'utf8'));
     const qs=Array.isArray(raw)?raw:Array.isArray(raw.questions)?raw.questions:Object.values(raw).filter(Array.isArray).flat();
     const existing=new Set(qs.map(q=>normalize(q?.question||q?.题干||q?.stem||q?.title)).filter(Boolean));
     const count=[...stems].filter(x=>existing.has(x)).length;if(count)overlap.push(s.id+'：'+count+' 题');
    }catch{}
   }
   registry.push(prepared.metadata);dataPath='hfut-quiz_cf/public/'+prepared.metadata.file;
  }
  if(form.mode==='new')parseCommunityBank(prepared.rows,prepared.metadata);
 }catch(e){
  // 错误消息不回显用户的附件、链接或任意题目内容。
  const msg=String(e.message||'').replace(/[\r\n]/g,' ').slice(0,180);
  comment('自动校验未通过。请核对题库文件、目标科目、答案、来源和授权后编辑本 Issue 重试。\n\n原因：'+msg.replace(/[<>&@]/g,''));
  return;
 }
 const {metadata,rows,report}=prepared;
 const courseName=form.mode==='append'?targetName:metadata.name;
 const title=bankContributionTitle(courseName,report.added??rows.length,form.mode==='append');
 writeFileSync(writeRegistryPath,JSON.stringify(registry,null,2)+'\n');
 writeFileSync(dataPath,JSON.stringify(rows,null,2)+'\n');
 run('node',['--test','scripts/community-bank.test.mjs','scripts/issue-bank.test.mjs','scripts/bank-supplements.test.mjs']);
 git('add','--',writeRegistryPath,dataPath);
 const remote=git('ls-remote','--heads','origin','refs/heads/'+branch);
 if(remote){
  git('fetch','origin','refs/heads/'+branch);
  const paths=git('diff','--name-only','HEAD...FETCH_HEAD').split('\n').sort();
  if(JSON.stringify(paths)!==JSON.stringify([writeRegistryPath,dataPath].sort())||git('show','FETCH_HEAD:'+dataPath)!==readFileSync(dataPath,'utf8').trimEnd()||git('show','FETCH_HEAD:'+writeRegistryPath)!==readFileSync(writeRegistryPath,'utf8').trimEnd())throw Error('既有投稿分支与当前内容不一致，请维护者检查');
 }else{
  git('switch','-c',branch);git('commit','-m',title);git('push','origin','HEAD:refs/heads/'+branch);
 }
 const safeCourseName=String(courseName||'').replace(/[`@[\]<>\r\n]/g,'').trim();
 const body=['来自公开 Issue，必须人工核对答案、来源、授权和重复题后合并。','Closes #'+number,'课程：`'+safeCourseName+'`','题量：'+rows.length+'；本次新增：'+(report.added??rows.length)+'；跳过重复：'+(report.skipped??0)+'；跳过冲突：'+(report.conflictSkipped??0)+'；冲突原投稿序号：'+(report.conflictIndices?.join('、')||'无')+'；投稿重复题组：'+report.duplicates.length+'；投稿缺解析：'+report.missingExplanation+'。','既有题库题干重合提示（仅文本比较）：'+(overlap.length?overlap.slice(0,8).join('；'):'未发现或不适用')+'。','来源、许可及署名见注册表。','<!-- qbank-author:'+author+' -->'].join('\n\n');
 gh('pr','create','--repo',repo,'--base','main','--head',branch,'--title',title,'--body',body);
 const pr=find();if(!pr)throw Error('PR 创建未确认');
 comment('自动检查通过，已生成待审核 PR #'+pr.number+'。本次新增 '+(report.added??rows.length)+' 题，重复题组 '+report.duplicates.length+'，跳过重复 '+(report.skipped??0)+' 题，跳过冲突 '+(report.conflictSkipped??0)+' 题，缺解析 '+report.missingExplanation+' 题。人工审核合并并发布后才会正式收录。');
}
try{await main();}catch{console.error('Issue 投稿处理失败，请检查凭据、分支或 CI。');try{comment('机器人处理暂时失败，维护者可以检查 Actions 日志；请勿重复创建 Issue。');}catch{}process.exitCode=1;}
