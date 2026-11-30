import {dispatchBankContribution} from './contribution-dispatch.js';
import {registeredCommunitySubject} from './community-registry.js';
import {LEGACY_TARGETS} from '../../hfut-quiz_cf/src/utils/supplementIds.js';
import {MAX_BANK_BYTES,validateSubmission} from '../../hfut-quiz_cf/src/utils/communityBankContract.js';
const idPattern=/^[a-f0-9]{32}$/;
const send=(c,data,status=200)=>{c.header('Cache-Control','no-store');return c.json(data,status);};
async function body(c,max=MAX_BANK_BYTES+10000){
 const length=Number(c.req.header('Content-Length')||0);
 if(length>max)throw Error('请求过大');
 const raw=await c.req.text();
 if(new TextEncoder().encode(raw).length>max)throw Error('请求过大');
 return JSON.parse(raw);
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
  let s;
  try{s=validateSubmission(await body(c)).submission;if(Boolean(s.targetSubject)!==append)throw Error('投稿方式与请求路径不匹配');if(s.targetSubject&&!LEGACY_TARGETS.includes(s.targetSubject)&&!await registeredCommunitySubject(s.targetSubject))throw Error('目标题库不存在或暂不可用');}catch(e){return send(c,{error:e.message||'题库格式不合法'},400);}
  try{
   const id=crypto.randomUUID().replaceAll('-','');
   const result=await c.env.DB.prepare("INSERT INTO BankContributions(id,user_id,name,contributor,question_count,payload) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM BankContributions WHERE user_id=? AND created_at>datetime('now','-1 day'))<3 AND NOT EXISTS(SELECT 1 FROM BankContributions WHERE user_id=? AND name=? AND status IN ('pending','processing','review'))")
    .bind(id,uid,s.name,s.contributor||'匿名用户',s.questions.length,JSON.stringify(s),uid,uid,s.name).run();
   if(result.meta.changes!==1)return send(c,{error:'同一课程已有待审核投稿，或今日投稿次数已达 3 次'},409);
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
   const r=await c.env.DB.prepare("UPDATE BankContributions SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id,uid).run();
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
    const row=await db.prepare("SELECT payload FROM BankContributions WHERE id=? AND status='processing'").bind(b.id).first();
    return row?send(c,{success:true,submission:JSON.parse(row.payload)}):send(c,{error:'Not claimable'},409);
   }
   if(b.action==='reject'){
    if(typeof b.note!=='string'||b.note.length>300)return send(c,{error:'Invalid review note'},400);
    const r=await db.prepare("UPDATE BankContributions SET status='closed',payload=json_set(payload,'$.reviewNote',?),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='processing'").bind(b.note,b.id).run();
    return r.meta.changes===1?send(c,{success:true}):send(c,{error:'No active contribution'},409);
   }
   if(!['review','merged','closed'].includes(b.action)||!Number.isSafeInteger(b.pr)||b.pr<=0)return send(c,{error:'Invalid transition'},400);
   const r=await db.prepare("UPDATE BankContributions SET status=?,pr_number=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('processing','review') AND (pr_number IS NULL OR pr_number=?)").bind(b.action,b.pr,b.id,b.pr).run();
   return r.meta.changes===1?send(c,{success:true}):send(c,{error:'No active contribution'},409);
  }catch{return send(c,{error:'Queue unavailable'},503);}
 });
}
