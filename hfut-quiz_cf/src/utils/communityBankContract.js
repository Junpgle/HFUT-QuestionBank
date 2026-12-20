import {isContributionTarget} from './supplementIds.js';
// 前端、Worker 和审核脚本共同使用的严格投稿契约；不猜测答案。
export const MAX_BANK_BYTES=5_000_000, MAX_BANK_SINGLE_ROW_BYTES=1_500_000, MAX_BANK_CHUNK_BYTES=300_000, MAX_BANK_QUESTIONS=2000;
export const COMMUNITY_SUBJECT=/^community-[a-f0-9]{32}$/;
export const COMMUNITY_QUESTION=/^COMM-([a-f0-9]{32})-Q([1-9]\d*)$/;
export const CATEGORIES=['专业课程','公共课程','思想政治','其他'];
export const SOURCES=['学习通自测','雨课堂自测','课程习题','慕课','个人整理','其他'];
export const TYPES=['single','multiple','judgment','fill','big'];
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const plain=(x,max,required=true)=>{
 check(typeof x==='string'&&x.length<=max,'文本类型或长度不合法');
 const s=x.trim();
 check(!required||s.length>0,'必填内容为空');
 // eslint-disable-next-line no-control-regex
 check(!/[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s),'文本含控制字符');
 check(!/[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b1[3-9]\d{9}\b/i.test(s),'疑似包含邮箱或手机号，请移除个人信息');
 check(!/<\/?(?:script|iframe|object|embed|img|svg|style)\b|!\[|data:image\//i.test(s),'暂不支持图片或嵌入式内容');
 return s;
};
const normalize=s=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
export function normalizeQuestion(q,index=0){
 const fail=msg=>{throw Error('第 '+(index+1)+' 题：'+msg);};
 try{
  check(q&&typeof q==='object'&&!Array.isArray(q),'题目必须是对象');
  check(!['image','images','questionImage','imageUrl','attachments'].some(k=>q[k]),'暂不支持图片附件，请联系维护者');
  const type=q.type;check(TYPES.includes(type),'不支持的题型');
  const question=plain(q.question,8000),category=plain(q.category??'全部题目',120);
  const explanation=plain(q.explanation??'',20000,false);
  let options,rawAnswer;
  const internal=q.rawAnswer!==undefined;
  if(type==='judgment'){
   options=['正确','错误'];
   if(internal){
    check(Array.isArray(q.options)&&q.options.length===2&&q.options[0]==='正确'&&q.options[1]==='错误','判断题选项须为正确、错误');
    rawAnswer=q.rawAnswer;
   }else{
    check(typeof q.answer==='boolean','判断题答案须为 true 或 false');
    rawAnswer=[q.answer?0:1];
   }
  }else if(type==='fill'||type==='big'){
   const answer=internal?(Array.isArray(q.options)&&q.options.length===1?q.options[0]:null):q.answer;
   options=[plain(answer,12000)];check(options[0]!=='点击查看解析'&&options[0]!=='暂无答案','缺少明确参考答案');
   rawAnswer=internal?q.rawAnswer:[0];
  }else{
   check(Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=8,'选择题须有 2–8 个选项');
   options=q.options.map(x=>plain(x,4000));
   check(new Set(options.map(normalize)).size===options.length,'选项内容重复');
   if(internal)rawAnswer=q.rawAnswer;
   else if(typeof q.answer==='string'&&/^[A-H]+$/i.test(q.answer.trim()))rawAnswer=[...q.answer.trim().toUpperCase()].map(x=>x.charCodeAt(0)-65);
   else if(Number.isInteger(q.answer))rawAnswer=[q.answer];
   else rawAnswer=q.answer;
  }
  check(Array.isArray(rawAnswer)&&rawAnswer.length>0&&rawAnswer.every(a=>Number.isInteger(a)&&a>=0&&a<options.length),'答案缺失或选项下标越界');
  check(new Set(rawAnswer).size===rawAnswer.length&&(type==='multiple'||rawAnswer.length===1),'答案数量不符合题型');
  return {type,question,options,rawAnswer:[...rawAnswer].sort((a,b)=>a-b),category,explanation};
 }catch(e){fail(e.message);}
}
export function inspectQuestions(rows){
 check(Array.isArray(rows)&&rows.length>0&&rows.length<=MAX_BANK_QUESTIONS,'题量须为 1–'+MAX_BANK_QUESTIONS+' 道');
 const questions=rows.map(normalizeQuestion),seen=new Map(),duplicates=[],conflicts=[];
 questions.forEach((q,i)=>{
  const key=JSON.stringify([q.type,normalize(q.question),q.options.map(normalize).sort()]);
  const answer=JSON.stringify(q.rawAnswer.map(a=>normalize(q.options[a])).sort());
  if(seen.has(key)){const old=seen.get(key);(old.answer===answer?duplicates:conflicts).push([old.index+1,i+1]);}
  else seen.set(key,{index:i,answer});
 });
 return {questions,duplicates,conflicts,chapters:new Set(questions.map(q=>q.category)).size,missingExplanation:questions.filter(q=>!q.explanation||q.explanation==='暂无解析').length};
}
// 接受规范的 GitHub 个人主页，不允许仓库路径、查询、凭据或其他域名。
export function normalizeGitHubProfile(value=''){
 check(typeof value==='string'&&value.length<=100,'GitHub 主页格式不合法');
 const raw=value.trim();if(!raw)return '';
 const m=/^https:\/\/github\.com\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/?$/i.exec(raw);
 check(m&&!m[1].includes('--'),'请输入 https://github.com/用户名 格式的 GitHub 主页');
 return 'https://github.com/'+m[1].toLowerCase();
}
export function validateSubmission(b){
 check(b&&b.publishConsent===true&&b.hasRights===true,'须确认分享权利及公开投稿同意');
 const name=plain(b.name,100),source=plain(b.source,500),license=plain(b.license,300);
 check(!/[\r\n\t]/.test(name),'课程名称须为单行文本');
 check(CATEGORIES.includes(b.category)&&SOURCES.includes(b.sourceType),'请选择有效分类和来源');
 const contributor=plain(b.contributor??'',24,false);
 check(!contributor||/^[\p{L}\p{N}_ -]{1,24}$/u.test(contributor)&&!/\d{8,}/.test(contributor),'署名不合法，请修改或匿名投稿');
 const githubProfile=normalizeGitHubProfile(b.githubProfile??'');
 check(!githubProfile||(contributor&&!/^(匿名|匿名用户|anonymous|anonymous user)$/i.test(contributor)&&b.githubCoauthorConsent===true),'GitHub 共同作者须公开署名并确认本人账号及授权');
 const report=inspectQuestions(b.questions);
 check(!report.conflicts.length,'存在同题不同答案，请先核对第 '+report.conflicts[0]?.join('、')+' 题');
 const targetSubject=b.targetSubject??'';
 check(targetSubject===''||isContributionTarget(targetSubject),'增量投稿目标科目不合法');
 const submission={name,category:b.category,sourceType:b.sourceType,source,license,contributor,hasRights:true,publishConsent:true,questions:report.questions,...(githubProfile?{githubProfile,githubCoauthorConsent:true}:{}),...(targetSubject?{targetSubject}:{})};
 check(new TextEncoder().encode(JSON.stringify(submission)).length<=MAX_BANK_BYTES,'题库超过 5 MB，暂不支持投稿');
 return {submission,report};
}
export function prepareCommunityBank(id,b){
 check(/^[a-f0-9]{32}$/.test(id),'投稿编号不合法');
 const {submission:s,report}=validateSubmission(b);
 const subjectId='community-'+id,chapters=[],chapterIds=new Map();
 const rows=s.questions.map((q,i)=>{
  if(!chapterIds.has(q.category)){const n=chapters.length+1;chapterIds.set(q.category,n);chapters.push({id:n,name:q.category});}
  return {...q,id:'COMM-'+id+'-Q'+(i+1),lectureId:chapterIds.get(q.category),explanation:q.explanation||'暂无解析'};
 });
 const metadata={id:subjectId,name:s.name,shortName:s.name,category:s.category,tags:[s.sourceType,'社区贡献'],icon:'📚',description:s.sourceType+' · '+rows.length+' 道题',file:subjectId+'.json',questionCount:rows.length,lectures:chapters,contributor:s.contributor||'匿名用户',source:s.source,license:s.license,schemaVersion:1};
 return {metadata,rows,report};
}
export function communityQuestionBelongs(subject,id){
 if(subject==='microfilm')return typeof id==='string'&&/^MICROFILM-[1-9]\d*$/.test(id);
 const m=typeof id==='string'&&id.match(COMMUNITY_QUESTION);
 return !!m&&subject==='community-'+m[1];
}
