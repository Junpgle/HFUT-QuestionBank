// Corrections are private until an explicitly authorized public PR is opened.
export const correctionIds={
 ...Object.fromEntries(["cql-xingce-2026-spring","cql-hanzi","cql-career","cql-sociology"].map(id=>[id,new RegExp('^CQL-'+id.slice(4).toUpperCase()+'-\\d+
 innovation:/^(L[1-7]-\d+|OLD-99-\d+)$/, maogai:/^MG-\d+$/,
 'hgdmy-maogai':/^HGD-MG-\d+$/, 'english-culture':/^ENG-CUL-\d+$/,
 'cultural-relics':/^RELICS-\d+$/,
 ...Object.fromEntries(['sizheng','mayuan','jingang','xigai','xingce','gongtongti'].map(s=>['hgdmy-'+s,new RegExp('^HGD-'+s.toUpperCase()+'-Q\\d+$')]))
};
const uuid=/^[a-f0-9-]{36}$/;
const send=(c,data,status=200)=>{c.header('Cache-Control','no-store');return c.json(data,status);};
const clean=(value,max)=>typeof value==='string'&&value.length<=max?value.trim():null;
// Basic screening only; submitter must also verify that the public text contains no personal data.
const publicText=s=>!/[<>@\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s)&&!/(https?:\/\/|www\.|\/\/|!\[|\]\(|\[[^\]\n]*\]:|\b1[3-9]\d{9}\b)/i.test(s);
export function validateCorrection(b){
 if(!b||!Object.hasOwn(correctionIds,b.subject)||typeof b.questionId!=='string'||!correctionIds[b.subject].test(b.questionId)||b.publishConsent!==true)return null;
 const stem=clean(b.stem,8000),original=clean(b.original,20000),proposed=clean(b.proposed,5000),reason=clean(b.reason,1000),alias=clean(b.contributor,24);
 if(!stem||original===null||!proposed||!reason||alias===null||proposed===original||!publicText(proposed)||!publicText(reason))return null;
 if(alias&&(!/^[\p{L}\p{N}_ -]{1,24}$/u.test(alias)||/\d{8,}/.test(alias)))return null;
 return {stem,original,proposed,reason,contributor:alias||'匿名用户'};
}
async function readBody(c){
 const body=await c.req.text();if(body.length>64000)throw Error('body too large');return JSON.parse(body);
}
async function isJob(c){
 const secret=c.env.QBANK_CORRECTION_SECRET,provided=c.req.header('Authorization')||'';
 if(typeof secret!=='string'||secret.length<32||!provided.startsWith('Bearer ')||provided.length>4096)return false;
 const digest=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)));
 const [a,b]=await Promise.all([digest(secret),digest(provided.slice(7))]);let diff=0;
 for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
const fields='id,subject,question_id,stem,original,proposed,reason,contributor,status,batch_key,pr_number,created_at';
export function registerCorrectionRoutes(app){
 app.post('/api/question-corrections',async c=>{
  const uid=c.get('user')?.id;
  try{
   const b=await readBody(c),v=validateCorrection(b);
   if(!v)return send(c,{error:'请填写有效勘误、理由及公开确认；不得包含个人信息、链接或 HTML'},400);
   const id=crypto.randomUUID();
   const r=await c.env.DB.prepare("INSERT OR IGNORE INTO QuestionCorrections(id,user_id,subject,question_id,stem,original,proposed,reason,contributor) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM QuestionCorrections WHERE user_id=? AND created_at>datetime('now','-1 day'))<10")
    .bind(id,uid,b.subject,b.questionId,v.stem,v.original,v.proposed,v.reason,v.contributor,uid).run();
   if(r.meta.changes!==1)return send(c,{error:'同一题已有待处理勘误，或今日提交次数已达上限（10条）'},409);
   return send(c,{success:true,id},201);
  }catch{return send(c,{error:'暂时无法提交勘误，请稍后重试'},503);}
 });
 app.get('/api/question-corrections',async c=>{
  try{const r=await c.env.DB.prepare('SELECT id,subject,question_id,stem,contributor,status,pr_number,created_at FROM QuestionCorrections WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(c.get('user')?.id).all();return send(c,{items:r.results||[]});}
  catch{return send(c,{error:'暂时无法读取勘误'},503);}
 });
 app.post('/api/question-corrections/cancel',async c=>{
  try{const b=await readBody(c);if(!uuid.test(b?.id))return send(c,{error:'无效记录'},400);
   const r=await c.env.DB.prepare("UPDATE QuestionCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id,c.get('user')?.id).run();
   return r.meta.changes===1?send(c,{success:true}):send(c,{error:'已进入处理或不属于当前账号，请联系维护者'},409);
  }catch{return send(c,{error:'撤回未确认'},503);}
 });
 // Separate machine credential; never accepts ordinary login JWTs. No user IDs or emails leave D1.
 app.get('/api/correction-jobs',async c=>{
  if(!await isJob(c))return send(c,{error:'Unauthorized'},401);
  try{
   const active=await c.env.DB.prepare("SELECT "+fields+" FROM QuestionCorrections WHERE status IN ('processing','review') ORDER BY created_at LIMIT 500").all();
   const pending=await c.env.DB.prepare("SELECT "+fields+" FROM QuestionCorrections WHERE status='pending' ORDER BY created_at LIMIT 100").all();
   return send(c,{items:[...(active.results||[]),...(pending.results||[])]});
  }catch{return send(c,{error:'Queue unavailable'},503);}
 });
 app.post('/api/correction-jobs',async c=>{
  if(!await isJob(c))return send(c,{error:'Unauthorized'},401);
  try{
   const b=await readBody(c),ids=b?.ids;
   if(!Array.isArray(ids)||!ids.length||ids.length>20||ids.some(id=>!uuid.test(id)))return send(c,{error:'Invalid IDs'},400);
   const db=c.env.DB;
   if(b.action==='claim'&&uuid.test(b.batch)){
    await db.batch(ids.map(id=>db.prepare("UPDATE QuestionCorrections SET status='processing',batch_key=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=QuestionCorrections.user_id AND w.resumed_at IS NULL)").bind(b.batch,id)));
    const r=await db.prepare("SELECT "+fields+" FROM QuestionCorrections WHERE batch_key=? AND status='processing' ORDER BY created_at").bind(b.batch).all();
    return send(c,{items:r.results||[]});
   }
   if(b.action==='check'&&uuid.test(b.batch)){
    const r=await db.prepare("SELECT id FROM QuestionCorrections WHERE batch_key=? AND status='processing' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=QuestionCorrections.user_id AND w.resumed_at IS NULL)").bind(b.batch).all();
    return send(c,{active:(r.results||[]).map(x=>x.id)});
   }
   if(b.action==='status'&&['review','merged','closed','conflict'].includes(b.status)&&(b.status==='conflict'||Number.isSafeInteger(b.pr)&&b.pr>0)){
    await db.batch(ids.map(id=>db.prepare("UPDATE QuestionCorrections SET status=?,pr_number=COALESCE(?,pr_number),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('processing','review')").bind(b.status,b.pr||null,id)));
    return send(c,{success:true});
   }
   return send(c,{error:'Invalid action'},400);
  }catch{return send(c,{error:'Queue update failed'},503);}
 });
}
)])),
 innovation:/^(L[1-7]-\d+|OLD-99-\d+)$/, maogai:/^MG-\d+$/,
 'hgdmy-maogai':/^HGD-MG-\d+$/, 'english-culture':/^ENG-CUL-\d+$/,
 'cultural-relics':/^RELICS-\d+$/,
 ...Object.fromEntries(['sizheng','mayuan','jingang','xigai','xingce','gongtongti'].map(s=>['hgdmy-'+s,new RegExp('^HGD-'+s.toUpperCase()+'-Q\\d+$')]))
};
const uuid=/^[a-f0-9-]{36}$/;
const send=(c,data,status=200)=>{c.header('Cache-Control','no-store');return c.json(data,status);};
const clean=(value,max)=>typeof value==='string'&&value.length<=max?value.trim():null;
// Basic screening only; submitter must also verify that the public text contains no personal data.
const publicText=s=>!/[<>@\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s)&&!/(https?:\/\/|www\.|\/\/|!\[|\]\(|\[[^\]\n]*\]:|\b1[3-9]\d{9}\b)/i.test(s);
export function validateCorrection(b){
 if(!b||!Object.hasOwn(correctionIds,b.subject)||typeof b.questionId!=='string'||!correctionIds[b.subject].test(b.questionId)||b.publishConsent!==true)return null;
 const stem=clean(b.stem,8000),original=clean(b.original,20000),proposed=clean(b.proposed,5000),reason=clean(b.reason,1000),alias=clean(b.contributor,24);
 if(!stem||original===null||!proposed||!reason||alias===null||proposed===original||!publicText(proposed)||!publicText(reason))return null;
 if(alias&&(!/^[\p{L}\p{N}_ -]{1,24}$/u.test(alias)||/\d{8,}/.test(alias)))return null;
 return {stem,original,proposed,reason,contributor:alias||'匿名用户'};
}
async function readBody(c){
 const body=await c.req.text();if(body.length>64000)throw Error('body too large');return JSON.parse(body);
}
async function isJob(c){
 const secret=c.env.QBANK_CORRECTION_SECRET,provided=c.req.header('Authorization')||'';
 if(typeof secret!=='string'||secret.length<32||!provided.startsWith('Bearer ')||provided.length>4096)return false;
 const digest=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)));
 const [a,b]=await Promise.all([digest(secret),digest(provided.slice(7))]);let diff=0;
 for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
const fields='id,subject,question_id,stem,original,proposed,reason,contributor,status,batch_key,pr_number,created_at';
export function registerCorrectionRoutes(app){
 app.post('/api/question-corrections',async c=>{
  const uid=c.get('user')?.id;
  try{
   const b=await readBody(c),v=validateCorrection(b);
   if(!v)return send(c,{error:'请填写有效勘误、理由及公开确认；不得包含个人信息、链接或 HTML'},400);
   const id=crypto.randomUUID();
   const r=await c.env.DB.prepare("INSERT OR IGNORE INTO QuestionCorrections(id,user_id,subject,question_id,stem,original,proposed,reason,contributor) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM QuestionCorrections WHERE user_id=? AND created_at>datetime('now','-1 day'))<10")
    .bind(id,uid,b.subject,b.questionId,v.stem,v.original,v.proposed,v.reason,v.contributor,uid).run();
   if(r.meta.changes!==1)return send(c,{error:'同一题已有待处理勘误，或今日提交次数已达上限（10条）'},409);
   return send(c,{success:true,id},201);
  }catch{return send(c,{error:'暂时无法提交勘误，请稍后重试'},503);}
 });
 app.get('/api/question-corrections',async c=>{
  try{const r=await c.env.DB.prepare('SELECT id,subject,question_id,stem,contributor,status,pr_number,created_at FROM QuestionCorrections WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(c.get('user')?.id).all();return send(c,{items:r.results||[]});}
  catch{return send(c,{error:'暂时无法读取勘误'},503);}
 });
 app.post('/api/question-corrections/cancel',async c=>{
  try{const b=await readBody(c);if(!uuid.test(b?.id))return send(c,{error:'无效记录'},400);
   const r=await c.env.DB.prepare("UPDATE QuestionCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id,c.get('user')?.id).run();
   return r.meta.changes===1?send(c,{success:true}):send(c,{error:'已进入处理或不属于当前账号，请联系维护者'},409);
  }catch{return send(c,{error:'撤回未确认'},503);}
 });
 // Separate machine credential; never accepts ordinary login JWTs. No user IDs or emails leave D1.
 app.get('/api/correction-jobs',async c=>{
  if(!await isJob(c))return send(c,{error:'Unauthorized'},401);
  try{
   const active=await c.env.DB.prepare("SELECT "+fields+" FROM QuestionCorrections WHERE status IN ('processing','review') ORDER BY created_at LIMIT 500").all();
   const pending=await c.env.DB.prepare("SELECT "+fields+" FROM QuestionCorrections WHERE status='pending' ORDER BY created_at LIMIT 100").all();
   return send(c,{items:[...(active.results||[]),...(pending.results||[])]});
  }catch{return send(c,{error:'Queue unavailable'},503);}
 });
 app.post('/api/correction-jobs',async c=>{
  if(!await isJob(c))return send(c,{error:'Unauthorized'},401);
  try{
   const b=await readBody(c),ids=b?.ids;
   if(!Array.isArray(ids)||!ids.length||ids.length>20||ids.some(id=>!uuid.test(id)))return send(c,{error:'Invalid IDs'},400);
   const db=c.env.DB;
   if(b.action==='claim'&&uuid.test(b.batch)){
    await db.batch(ids.map(id=>db.prepare("UPDATE QuestionCorrections SET status='processing',batch_key=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=QuestionCorrections.user_id AND w.resumed_at IS NULL)").bind(b.batch,id)));
    const r=await db.prepare("SELECT "+fields+" FROM QuestionCorrections WHERE batch_key=? AND status='processing' ORDER BY created_at").bind(b.batch).all();
    return send(c,{items:r.results||[]});
   }
   if(b.action==='check'&&uuid.test(b.batch)){
    const r=await db.prepare("SELECT id FROM QuestionCorrections WHERE batch_key=? AND status='processing' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=QuestionCorrections.user_id AND w.resumed_at IS NULL)").bind(b.batch).all();
    return send(c,{active:(r.results||[]).map(x=>x.id)});
   }
   if(b.action==='status'&&['review','merged','closed','conflict'].includes(b.status)&&(b.status==='conflict'||Number.isSafeInteger(b.pr)&&b.pr>0)){
    await db.batch(ids.map(id=>db.prepare("UPDATE QuestionCorrections SET status=?,pr_number=COALESCE(?,pr_number),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('processing','review')").bind(b.status,b.pr||null,id)));
    return send(c,{success:true});
   }
   return send(c,{error:'Invalid action'},400);
  }catch{return send(c,{error:'Queue update failed'},503);}
 });
}
