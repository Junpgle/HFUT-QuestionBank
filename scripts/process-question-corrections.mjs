import {decodeCorrection,CORRECTION_TYPES} from '../hfut-quiz_cf/src/utils/correctionContract.js';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bankPath,applyCorrection,serializeBank,locate} from './correction-bank.mjs';
const secret=process.env.QBANK_CORRECTION_SECRET;
if(!secret||!process.env.GH_TOKEN)throw Error('Correction secrets missing');
// Use the already-enabled Workers hostname: zone-level Bot Fight Mode can challenge CI.
const apiUrl='https://hfut-backend.a674155783.workers.dev/api/correction-jobs';
async function api(body){
 const r=await fetch(apiUrl,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('Correction queue request failed: '+r.status+'; cf-ray='+ (r.headers.get('cf-ray')||'none')+'; cf-mitigated='+(r.headers.get('cf-mitigated')||'none')+'; content-type='+(r.headers.get('content-type')||'unknown'));
 return r.json();
}
const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024}).trim();
const gh=args=>run('gh',args);
const git=args=>run('git',args);
const fields='number,state,mergedAt,headRefName,isCrossRepository,baseRefName,url';
const ids=rows=>rows.map(r=>r.id);
const mark=(rows,status,pr)=>api({action:'status',ids:ids(rows),status,pr});
const by=(rows,key)=>Object.groupBy(rows,r=>r[key]);
const branchFor=(subject,batch)=>'qbank-corrections/'+subject+'-'+batch;
function readPR(branch){
 const list=JSON.parse(gh(['pr','list','--head',branch,'--base','main','--state','all','--limit','10','--json',fields]));
 const local=list.filter(p=>!p.isCrossRepository&&p.baseRefName==='main'&&p.headRefName===branch);
 if(local.length>1)throw Error('ambiguous correction branch');
 return local[0];
}
function publicSection(r,old){
 // Indent all user text to render it as plain code rather than executable links or mentions.
 const block=s=>String(s).split(/\r?\n/).map(l=>'    '+l).join('\n');
 const safeContributor='`'+String(r.contributor||'').replace(/[`\r\n]/g,'')+'`';
 const typed=decodeCorrection(r.proposed);
 if(typed){
  const labels={answer:'答案',explanation:'解析',stem:'题干',options:'选项'};
  const display=(key,value)=>key==='answer'&&Array.isArray(value)?value.map(i=>String.fromCharCode(65+i)+'（'+old.options[i]+'）').join('、'):key==='options'?value.map((x,i)=>String.fromCharCode(65+i)+'. '+x).join('\n'):String(value);
  const sections=Object.entries(typed.changes).map(([k,v])=>'原'+labels[k]+'：\n\n'+block(display(k,old[k]))+'\n\n建议'+labels[k]+'：\n\n'+block(display(k,v)));
  return '### '+r.question_id+' · '+CORRECTION_TYPES[typed.kind]+'\n\n贡献者：'+safeContributor+'\n\n勘误理由 / 依据：\n\n'+block(r.reason)+'\n\n'+sections.join('\n\n')+'\n'+(typed.kind==='answer'||typed.kind==='question'?'\n请人工核对保留的解析与答案、题面是否一致，必要时同步修改；不能仅凭投稿覆盖考试来源答案。\n':'');
 }
 return '### '+r.question_id+' · 解析勘误\n\n贡献者：'+safeContributor+'\n\n勘误理由 / 依据：\n\n'+block(r.reason)+'\n\n原解析：\n\n'+block(old)+'\n\n建议解析：\n\n'+block(r.proposed)+'\n';
}
async function reconcile(rows,pr){
 if(pr.state==='MERGED'){
  git(['fetch','origin','main']);
  const data=JSON.parse(git(['show','origin/main:'+bankPath(rows[0].subject,rows[0].question_id)]));
  for(const r of rows){
   let adopted=false;try{const {q}=locate(data,r.subject,r.question_id);adopted=q.explanationCorrection?.id===r.id;}catch{}
   await mark([r],adopted?'merged':'closed',pr.number);
  }
 }else await mark(rows,pr.state==='OPEN'?'review':'closed',pr.number);
}
async function processBatch(rows){
 const subject=rows[0].subject,batch=rows[0].batch_key,branch=branchFor(subject,batch);
 const existing=readPR(branch);
 if(existing){await reconcile(rows,existing);return;}
 git(['fetch','origin','main']);git(['switch','--detach','origin/main']);
 const path=bankPath(subject,rows[0].question_id),before=readFileSync(path,'utf8'),data=JSON.parse(before),valid=[],sections=[];
 for(const r of rows){
  try{const old=applyCorrection(data,r);valid.push(r);sections.push(publicSection(r,old));}
  catch{await mark([r],'conflict');}
 }
 if(!valid.length)return;
 const check=async()=>{const result=await api({action:'check',ids:ids(valid),batch});const active=new Set(result.active||[]);if(valid.some(r=>!active.has(r.id)))throw Error('Correction withdrawn; do not publish this batch');};
 await check();
 // Avoid overwriting an already published branch on a retry. The existing branch
 // must contain exactly the expected change; otherwise stop for manual inspection.
 const remote=git(['ls-remote','--heads','origin','refs/heads/'+branch]);
 if(remote){
  git(['fetch','origin','refs/heads/'+branch]);
  const saved=JSON.parse(git(['show','FETCH_HEAD:'+path]));
  if(JSON.stringify(saved)!==JSON.stringify(data))throw Error('Existing correction branch differs; inspect before publication');
  const changed=git(['diff','--name-only','origin/main...FETCH_HEAD']).split('\n');
  if(changed.length!==1||changed[0]!==path)throw Error('Unexpected branch changes');
 }else{
  git(['switch','-c',branch]);
  writeFileSync(path,serializeBank(data,before));
  git(['add','--',path]);
  git(['commit','-m','fix(banks): review '+subject+' question corrections']);
  await check();
  git(['push','origin','HEAD:refs/heads/'+branch]);
 }
 const dir=mkdtempSync(join(tmpdir(),'qbank-corrections-'));
 try{
  const body=join(dir,'body.md');
  writeFileSync(body,'## 用户勘误（待人工审核）\n\n本 PR 由工作流生成，未自动核实知识正确性。根据勘误类型修改对应字段与公开署名；不修改 ID、题型、章节、来源、掌握度或其他文件。答案及题面勘误必须核对课程原始评分依据和解析一致性。请核对教材及依据，必要时编辑或关闭 PR；不要自动合并。\n\n'+sections.join('\n'));
  await check();
  gh(['pr','create','--base','main','--head',branch,'--title','fix(banks): '+subject+' '+(new Set(valid.map(r=>decodeCorrection(r.proposed)?.kind||'explanation')).size===1?CORRECTION_TYPES[decodeCorrection(valid[0].proposed)?.kind||'explanation']:'综合勘误')+'（'+valid.length+'题）','--body-file',body]);
  const pr=readPR(branch);if(!pr)throw Error('PR not found after creation');
  await reconcile(valid,pr);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const response=await api();
if(!Array.isArray(response.items))throw Error('Invalid correction queue response');
// 下架题库的历史勘误保留，但暂停自动处理，避免阻塞其他题库或重新公开源文件。
const items=response.items.filter(r=>r.subject!=='cql-xingce-2026-spring');
console.log('Authenticated correction queue connection successful. Queue entries: '+items.length);
const busy=new Set();
let failedCount=0;
for(const rows of Object.values(by(items.filter(r=>r.status==='review'),'pr_number'))){
 try{
  const pr=JSON.parse(gh(['pr','view',String(rows[0].pr_number),'--json',fields]));
  if(pr.isCrossRepository||pr.baseRefName!=='main'||pr.headRefName!==branchFor(rows[0].subject,rows[0].batch_key))throw Error('Unexpected correction PR');
  await reconcile(rows,pr);if(pr.state==='OPEN')busy.add(rows[0].subject);
 }catch(err){
  failedCount+=1;busy.add(rows[0].subject);
  console.error('Review batch failed for '+rows[0].subject+':',err?.message||err);
 }
}
for(const rows of Object.values(by(items.filter(r=>r.status==='processing'),'batch_key'))){
 busy.add(rows[0].subject);
 try{await processBatch(rows);}
 catch(err){failedCount+=1;console.error('Processing batch failed for '+rows[0].subject+':',err?.message||err);}
}
const pendingGroups=Object.groupBy(items.filter(r=>r.status==='pending'),r=>r.subject+'|'+(r.question_id.startsWith('SUP-')?'supplement':'base'));
for(const rows of Object.values(pendingGroups)){
 const subject=rows[0].subject;
 if(busy.has(subject))continue;
 const seen=new Set(),selected=rows.filter(r=>{if(seen.has(r.question_id))return false;seen.add(r.question_id);return true;}).slice(0,10);
 if(!selected.length)continue;
 try{
  const batch=selected[0].id,claimed=await api({action:'claim',ids:ids(selected),batch});
  if(claimed.items.length){busy.add(subject);await processBatch(claimed.items);}
 }catch(err){
  failedCount+=1;busy.add(subject);
  console.error('Pending batch failed for '+subject+':',err?.message||err);
 }
}
if(failedCount>0)process.exitCode=1;
