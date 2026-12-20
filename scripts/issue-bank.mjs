import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inspectQuestions,validateSubmission,prepareCommunityBank,MAX_BANK_BYTES,MAX_BANK_QUESTIONS} from '../hfut-quiz_cf/src/utils/communityBankContract.js';

const REPO='Junpgle/HFUT-QuestionBank';
const LIMIT=MAX_BANK_BYTES+50000;
const consent='- [x] 我有权公开分享这些题目，并同意在公开 Issue 和审核 PR 中展示投稿内容。';
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
export function parseIssue(issue){
 const mode=issue.title?.startsWith('[题库投稿]')?'new':issue.title?.startsWith('[题库增量]')?'append':null;
 check(mode,'不是题库投稿模板');
 check(Number.isSafeInteger(issue.number)&&issue.number>0,'无效 Issue 编号');
 check(typeof issue.body==='string'&&issue.body.length<=30000,'投稿表单过长或为空');
 const fields=new Map();
 let key='';
 for(const line of issue.body.replace(/\r\n/g,'\n').split('\n')){
  const m=line.match(/^### (.+)$/);
  if(m){key=m[1];check(!fields.has(key),'表单字段重复');fields.set(key,[]);}
  else if(key)fields.get(key).push(line);
 }
 const field=k=>{
  const value=(fields.get(k)||[]).join('\n').trim();
  return value==='_No response_'?'':value;
 };
 check(field('投稿确认')===consent,'请勾选投稿确认');
 const attribution=field('题库署名');
 const login=issue.user?.login||'';
 // 兼容旧版下拉表单：旧的“GitHub 用户名”仍映射到提交者账号，“题库内匿名”仍为空。
 const contributor=attribution==='GitHub 用户名'
  ?(/^[\p{L}\p{N}_ -]{1,24}$/u.test(login)&&!/\d{8,}/.test(login)?login:'')
  :attribution==='题库内匿名'?'':attribution;
 const file=field('题库文件');
 // 只接受单一 GitHub 上传附件，不处理任意外链、HTML 或用户提供的文件路径。
 const m=file.match(/^\[[^\]\r\n]+\]\((https:\/\/github\.com\/user-attachments\/files\/[0-9]+\/[A-Za-z0-9_.%~-]+)\)$/);
 check(m,'请在题库文件栏上传一份 GitHub 附件（JSON 或 ZIP），不要粘贴其他链接');
 const url=new URL(m[1]);
 const filename=decodeURIComponent(url.pathname.split('/').at(-1));
 check(/^[^/\\\x00-\x1f]+\.(json|zip)$/i.test(filename),'仅支持 JSON 或 ZIP');
 const name=field(mode==='new'?'课程名称':'目标题库');
 check(name.length>0&&name.length<=100&&!/[\r\n\t]/.test(name),'请填写有效的课程名称或 ID');
 return {mode,name,url:url.href,filename,category:field('课程分类'),sourceType:field('来源类型'),source:field('题目来源'),license:field('分享授权'),contributor,hasRights:true,publishConsent:true};
}
export function issueBankId(number){
 check(Number.isSafeInteger(number)&&number>0,'无效 Issue 编号');
 return createHash('sha256').update(REPO+'#'+number).digest('hex').slice(0,32);
}
const redirectHosts=new Set(['github.com','objects.githubusercontent.com','user-images.githubusercontent.com','github-production-user-asset-6210df.s3.amazonaws.com','github-production-user-asset-6210df.s3.us-east-1.amazonaws.com']);
export async function downloadAttachment(url,fetcher=fetch){
 let current=new URL(url);
 check(current.origin==='https://github.com'&&/^\/user-attachments\/files\/[0-9]+\/[^/]+$/.test(current.pathname)&&!current.search&&!current.hash,'不可信附件地址');
 for(let redirects=0;redirects<=4;redirects++){
  check(current.protocol==='https:'&&!current.username&&!current.password&&!current.port&&redirectHosts.has(current.hostname),'不可信附件重定向');
  const response=await fetcher(current.href,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{Accept:'application/octet-stream'}});
  if([301,302,303,307,308].includes(response.status)){
   const loc=response.headers.get('location');await response.body?.cancel();
   check(loc,'附件重定向缺少地址');current=new URL(loc,current);continue;
  }
  check(response.ok&&response.body,'无法下载公开附件，请重新上传');
  if(Number(response.headers.get('content-length'))>LIMIT){await response.body.cancel();throw Error('附件过大');}
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;check(size<=LIMIT,'附件过大');chunks.push(value);}
  }finally{await reader.cancel();}
  return Buffer.concat(chunks,size);
 }
 throw Error('附件重定向次数过多');
}
export function parseAttachment(bytes,filename){
 check(bytes.length<=LIMIT,'附件过大');
 let data=bytes;
 if(/\.zip$/i.test(filename)){
  // 不解压到磁盘，不使用文件名作为路径；仅读取一个普通 JSON 成员，限制解压体积。
  try{data=execFileSync('python3',['-c',[
   'import io,sys,zipfile,stat',
   'limit='+LIMIT,
   'with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read(limit+1))) as z:',
   '  entries=z.infolist()',
   '  assert len(entries)==1',
   '  e=entries[0]',
   '  assert not e.is_dir() and not e.flag_bits & 1 and not stat.S_ISLNK(e.external_attr >> 16)',
   '  assert e.filename.lower().endswith(".json") and e.file_size<=limit',
   '  with z.open(e) as f:',
   '    b=f.read(limit+1)',
   '    assert len(b)<=limit',
   '    sys.stdout.buffer.write(b)'
  ].join('\n')],{input:bytes,maxBuffer:LIMIT+1024,timeout:10000,stdio:['pipe','pipe','pipe']});}
  catch{throw Error('ZIP 必须只包含一份未加密的 JSON，且解压后不超过大小限制');}
 }else check(/\.json$/i.test(filename),'仅支持 JSON 或 ZIP');
 let raw;try{raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data).replace(/^\uFEFF/,''));}catch{throw Error('附件不是有效 UTF-8 JSON');}
 const rows=Array.isArray(raw)?raw:raw?.questions;
 check(Array.isArray(rows),'需要 Qbank JSON 数组或 questions 数组');
 return rows;
}
export function prepareNewIssueBank(number,form,questions){
 return prepareCommunityBank(issueBankId(number),{...form,questions});
}
export function appendIssueBank(number,form,questions,meta,existing){
 const {submission,report:incoming}=validateSubmission({...form,name:meta.name,category:meta.category,questions});
 check(Array.isArray(existing)&&existing.length===meta.questionCount,'现有题库题量不匹配');
 // 按内容判重；既有题目/章节 ID 和原始元数据不变。
 const combined=inspectQuestions([...existing,...submission.questions]);
 check(!combined.conflicts.length,'增量题目与现有题库存在答案冲突，请人工核对');
 const skipped=new Set(combined.duplicates.map(pair=>pair[1]-1).filter(i=>i>=existing.length));
 const unique=submission.questions.filter((_,i)=>!skipped.has(i+existing.length));
 check(unique.length,'未发现可追加的新题（全部重复）');
 check(existing.length+unique.length<=MAX_BANK_QUESTIONS,'合并后题量超过自动处理限制');
 const lectures=meta.lectures.map(x=>({...x}));
 let nextChapter=Math.max(0,...lectures.map(x=>x.id))+1;
 const id=meta.id.slice('community-'.length);
 let nextId=Math.max(0,...existing.map(q=>Number(q.id.split('-Q').at(-1))))+1;
 const additions=unique.map(q=>{
  let ch=lectures.find(x=>x.name===q.category);
  if(!ch){ch={id:nextChapter++,name:q.category};lectures.push(ch);}
  return {...q,id:'COMM-'+id+'-Q'+nextId++,lectureId:ch.id,explanation:q.explanation||'暂无解析'};
 });
 const rows=[...existing,...additions];
 const metadata={...meta,lectures,questionCount:rows.length,description:meta.tags[0]+' · '+rows.length+' 道题',contributions:[...(meta.contributions||[]),{issue:number,contributor:submission.contributor||'匿名用户',source:submission.source,license:submission.license,added:additions.length}]};
 return {metadata,rows,report:{...incoming,skipped:skipped.size,added:additions.length}};
}
