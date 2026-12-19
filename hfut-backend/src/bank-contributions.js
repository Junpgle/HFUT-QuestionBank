import {dispatchBankContribution} from './contribution-dispatch.js';
import {registeredCommunitySubject} from './community-registry.js';
import {LEGACY_TARGETS} from '../../hfut-quiz_cf/src/utils/supplementIds.js';
import {MAX_BANK_BYTES,MAX_BANK_SINGLE_ROW_BYTES,MAX_BANK_CHUNK_BYTES,MAX_BANK_QUESTIONS,validateSubmission} from '../../hfut-quiz_cf/src/utils/communityBankContract.js';
const idPattern=/^[a-f0-9]{32}$/;
const encoder=new TextEncoder();
const send=(c,data,status=200)=>{c.header('Cache-Control','no-store');return c.json(data,status);};
async function body(c,max=MAX_BANK_BYTES+10000){
 const length=Number(c.req.header('Content-Length')||0);
 if(length>max)throw Error('请求过大');
 const raw=await c.req.text();
 if(new TextEncoder().encode(raw).length>max)throw Error('请求过大');
 return JSON.parse(raw);
}
async function sha256(value){
 const digest=await crypto.subtle.digest('SHA-256',encoder.encode(value));
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
async function buildSubmissionStorage(submission){
 const fullPayload=JSON.stringify(submission),payloadBytes=encoder.encode(fullPayload).length;
 if(payloadBytes>MAX_BANK_BYTES)throw Error('题库超过 5 MB，暂不支持投稿');
 if(payloadBytes<=MAX_BANK_SINGLE_ROW_BYTES)return {payload:fullPayload,chunks:[]};
 const groups=[];let current=[],currentBytes=2;
 for(const question of submission.questions){
  const serialized=JSON.stringify(question),size=encoder.encode(serialized).length;
  if(size+2>MAX_BANK_CHUNK_BYTES)throw Error('单道题目超过 300 KB 分片限制');
  if(current.length&&currentBytes+1+size>MAX_BANK_CHUNK_BYTES){groups.push(current);current=[];currentBytes=2;}
  currentBytes+=(current.length?1:0)+size;
  current.push(question);
 }
 if(current.length)groups.push(current);
 if(!groups.length||groups.length>32)throw Error('题库分片数量超过安全上限');
 const questionsSha256=await sha256(JSON.stringify(submission.questions));
 const chunks=await Promise.all(groups.map(async(questions,index)=>{
  const payload=JSON.stringify(questions),bytes=encoder.encode(payload).length;
  return {index,questionCount:questions.length,payload,payloadBytes:bytes,sha256:await sha256(payload)};
 }));
 const metadata={...submission,questions:[],_storage:{mode:'chunks',chunkCount:chunks.length,payloadBytes,questionsSha256}};
 return {payload:JSON.stringify(metadata),chunks};
}
async function restoreSubmission(db,row){
 const stored=JSON.parse(row.payload),storage=stored?._storage;
 if(storage?.mode!=='chunks')return stored;
 if(!Number.isSafeInteger(storage.chunkCount)||storage.chunkCount<1||storage.chunkCount>32||!Number.isSafeInteger(storage.payloadBytes)||storage.payloadBytes<1||storage.payloadBytes>MAX_BANK_BYTES||! /^[a-f0-9]{64}$/.test(storage.questionsSha256||''))throw Error('投稿分片元数据不合法');
 const result=await db.prepare('SELECT chunk_index,question_count,payload,payload_bytes,sha256 FROM BankContributionChunks WHERE contribution_id=? ORDER BY chunk_index ASC').bind(row.id).all();
 const records=result.results||[];
 if(records.length!==storage.chunkCount)throw Error('投稿分片数量不完整');
 const questions=[];
 for(let index=0;index<records.length;index++){
  const chunk=records[index],bytes=encoder.encode(chunk.payload).length;
  if(Number(chunk.chunk_index)!==index||bytes!==Number(chunk.payload_bytes)||bytes>MAX_BANK_CHUNK_BYTES||! /^[a-f0-9]{64}$/.test(chunk.sha256||'')||await sha256(chunk.payload)!==chunk.sha256)throw Error('投稿分片校验失败');
  const parsed=JSON.parse(chunk.payload);
  if(!Array.isArray(parsed)||!parsed.length||parsed.length!==Number(chunk.question_count))throw Error('投稿分片题目数量不匹配');
  questions.push(...parsed);
  if(questions.length>MAX_BANK_QUESTIONS)throw Error('投稿题量超过安全上限');
 }
 if(questions.length!==Number(row.question_count)||await sha256(JSON.stringify(questions))!==storage.questionsSha256)throw Error('投稿整体校验失败');
 const {_storage,...metadata}=stored,submission={...metadata,questions};
 if(encoder.encode(JSON.stringify(submission)).length!==storage.payloadBytes)throw Error('投稿还原后的字节数不匹配');
 return validateSubmission(submission).submission;
}
async function authorized(c){
 const secret=c.env.QBANK_CORRECTION_SECRET,header=c.req.header('Authorization')||'';
 if(typeof secret!=='string'||secret.length<32||!header.startsWith('Bearer ')||header.length>4096)return false;
 const digest=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)));
 const [a,b]=await Promise.all([digest(secret),digest(header.slice(7))]);let diff=0;
 for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
const ownerFields="id,name,contributor,question_count,status,pr_number,created_at,json_extract(payload,'$.targetSubject') AS target_subject,json_extract(payload,'$.reviewNote') AS review_note";
export function registerBankContributionRoutes(app,{dispatch=dispatchBankContribution}={}){
 const submit=async(c,append)=>{
  const uid=c.get('user')?.id;if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请登录'},401);
  let s,storage;
  try{
   s=validateSubmission(await body(c)).submission;
   if(Boolean(s.targetSubject)!==append)throw Error('投稿方式与请求路径不匹配');
   if(s.targetSubject&&!LEGACY_TARGETS.includes(s.targetSubject)&&!await registeredCommunitySubject(s.targetSubject))throw Error('目标题库不存在或暂不可用');
   storage=await buildSubmissionStorage(s);
  }catch(e){return send(c,{error:e.message||'题库格式不合法'},400);}
  try{
   const id=crypto.randomUUID().replaceAll('-',''),db=c.env.DB;
   const statements=[db.prepare("INSERT INTO BankContributions(id,user_id,name,contributor,question_count,payload) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM BankContributions WHERE user_id=? AND created_at>datetime('now','-1 day'))<3 AND NOT EXISTS(SELECT 1 FROM BankContributions WHERE user_id=? AND name=? AND status IN ('pending','processing','review'))")
    .bind(id,uid,s.name,s.contributor||'匿名用户',s.questions.length,storage.payload,uid,uid,s.name)];
   for(const chunk of storage.chunks){
    statements.push(db.prepare('INSERT INTO BankContributionChunks(contribution_id,chunk_index,question_count,payload,payload_bytes,sha256) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM BankContributions WHERE id=?)')
     .bind(id,chunk.index,chunk.questionCount,chunk.payload,chunk.payloadBytes,chunk.sha256,id));
   }
   const results=await db.batch(statements);
   if(Number(results?.[0]?.meta?.changes)!==1)return send(c,{error:'同一课程已有待审核投稿，或今日投稿次数已达 3 次'},409);
   let reviewTrigger='manual';
   try{reviewTrigger=await dispatch(c.env);}catch{/* 已持久化，通知失败不影响投稿成功。 */}
   return send(c,{success:true,id,reviewTrigger,...(s.targetSubject?{targetSubject:s.targetSubject}:{})},201);
  }catch{return send(c,{error:'投稿服务暂不可用，请稍后重试'},503);}
 };
 app.post('/api/bank-contributions',c=>submit(c,false));
 app.post('/api/bank-contributions/append',c=>submit(c,true));
 app.get('/api/bank-contributions',async c=>{
  const uid=c.get('user')?.id;if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请登录'},401);
  try{const r=await c.env.DB.prepare('SELECT '+ownerFields+' FROM BankContributions WHERE user_id=? ORDER BY created_at DESC LIMIT 50').bind(uid).all();return send(c,{items:r.results||[]});}
  catch{return send(c,{error:'投稿记录暂不可用'},503);}
 });
 app.post('/api/bank-contributions/cancel',async c=>{
  const uid=c.get('user')?.id;if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请登录'},401);
  try{const b=await body(c,1000);if(!idPattern.test(b?.id||''))return send(c,{error:'无效编号'},400);
   const [r]=await c.env.DB.batch([
    c.env.DB.prepare("UPDATE BankContributions SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id,uid),
    c.env.DB.prepare("DELETE FROM BankContributionChunks WHERE contribution_id=? AND EXISTS(SELECT 1 FROM BankContributions WHERE id=? AND user_id=? AND status='cancelled')").bind(b.id,b.id,uid)
   ]);
   return r.meta.changes===1?send(c,{success:true}):send(c,{error:'已进入处理或记录不存在'},409);
  }catch{return send(c,{error:'撤回未确认'},503);}
 });
 app.get('/api/bank-contribution-jobs',async c=>{
  if(!await authorized(c))return send(c,{error:'Unauthorized'},401);
  try{
   const active=await c.env.DB.prepare("SELECT id,status,pr_number FROM BankContributions WHERE status IN ('processing','review') ORDER BY created_at LIMIT 100").all();
   const pending=await c.env.DB.prepare("SELECT id,status FROM BankContributions WHERE status='pending' ORDER BY created_at LIMIT 1").all();
   return send(c,{items:[...(active.results||[]),...(pending.results||[])]});
  }catch{return send(c,{error:'Queue unavailable'},503);}
 });
 app.post('/api/bank-contribution-jobs',async c=>{
  if(!await authorized(c))return send(c,{error:'Unauthorized'},401);
  try{
   const b=await body(c,2000);if(!idPattern.test(b?.id||''))return send(c,{error:'Invalid ID'},400);
   const db=c.env.DB;
   if(b.action==='check'){
    const row=await db.prepare("SELECT id FROM BankContributions WHERE id=? AND status='processing'").bind(b.id).first();
    return row?send(c,{success:true}):send(c,{error:'Contribution no longer active'},409);
   }
   if(b.action==='claim'){
    await db.prepare("UPDATE BankContributions SET status='processing',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND NOT EXISTS(SELECT 1 FROM BankContributions WHERE status IN ('processing','review'))").bind(b.id).run();
    const row=await db.prepare("SELECT id,payload,question_count FROM BankContributions WHERE id=? AND status='processing'").bind(b.id).first();
    if(!row)return send(c,{error:'Not claimable'},409);
    try{return send(c,{success:true,submission:await restoreSubmission(db,row)});}
    catch(error){
     console.error('[bank contribution restore]',error.message);
     // Close corrupted submissions and clean chunks so the global queue cannot deadlock permanently.
     await db.batch([
      db.prepare("UPDATE BankContributions SET status='closed',payload=json_set(payload,'$.reviewNote',?),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='processing'").bind('投稿分片完整性校验失败，请重新提交',b.id),
      db.prepare('DELETE FROM BankContributionChunks WHERE contribution_id=?').bind(b.id)
     ]).catch(()=>{});
     return send(c,{error:'投稿分片完整性校验失败，请联系维护者'},500);
    }
   }
   if(b.action==='reject'){
    if(typeof b.note!=='string'||b.note.length>300)return send(c,{error:'Invalid review note'},400);
    const [r]=await db.batch([
     db.prepare("UPDATE BankContributions SET status='closed',payload=json_set(payload,'$.reviewNote',?),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='processing'").bind(b.note,b.id),
     db.prepare("DELETE FROM BankContributionChunks WHERE contribution_id=? AND EXISTS(SELECT 1 FROM BankContributions WHERE id=? AND status='closed')").bind(b.id,b.id)
    ]);
    return r.meta.changes===1?send(c,{success:true}):send(c,{error:'No active contribution'},409);
   }
   if(!['review','merged','closed'].includes(b.action)||!Number.isSafeInteger(b.pr)||b.pr<=0)return send(c,{error:'Invalid transition'},400);
   const stmts=[db.prepare("UPDATE BankContributions SET status=?,pr_number=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('processing','review') AND (pr_number IS NULL OR pr_number=?)").bind(b.action,b.pr,b.id,b.pr)];
   if(b.action==='merged'||b.action==='closed'){
    stmts.push(db.prepare('DELETE FROM BankContributionChunks WHERE contribution_id=? AND EXISTS(SELECT 1 FROM BankContributions WHERE id=? AND status=?)').bind(b.id,b.id,b.action));
   }
   const [r]=await db.batch(stmts);
   return r.meta.changes===1?send(c,{success:true}):send(c,{error:'No active contribution'},409);
  }catch{return send(c,{error:'Queue unavailable'},503);}
 });
}
