export const POLICY_VERSION='2026-11-29';
export const validConsent=b=>b?.policyVersion===POLICY_VERSION&&b.consent===true&&b.transferConsent===true;
export function consentStatement(db,username,email,code){
  return db.prepare(`INSERT INTO AccountConsents(user_id,policy_version,terms_accepted_at,transfer_accepted_at)
    SELECT id,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM Users
    WHERE username=? AND lower(email)=lower(?) AND email_verified=0 AND verification_code=?
    ON CONFLICT(user_id) DO UPDATE SET policy_version=excluded.policy_version,
      terms_accepted_at=excluded.terms_accepted_at,transfer_accepted_at=excluded.transfer_accepted_at`).bind(POLICY_VERSION,username,email,code);
}
export function registerAccountPrivacyRoutes(app,{bcrypt,verifyLegacyPassword,invalidateRegisteredCount=()=>{}}){
  const send=(c,body,status=200)=>{c.header('Cache-Control','no-store');return c.json(body,status);};
  const id=c=>c.get('user')?.id;
  const validId=uid=>Number.isSafeInteger(uid)&&uid>0;
  app.get('/api/account/privacy',async c=>{
    if(!validId(id(c)))return send(c,{error:'请先登录'},401);
    try{
      const row=await c.env.DB.prepare('SELECT policy_version,terms_accepted_at,transfer_accepted_at FROM AccountConsents WHERE user_id=?').bind(id(c)).first();
      return send(c,{version:POLICY_VERSION,accepted:row?.policy_version===POLICY_VERSION,consent:row||null});
    }catch{return send(c,{error:'暂时无法读取协议状态'},503);}
  });
  app.post('/api/account/privacy',async c=>{
    const uid=id(c);if(!validId(uid))return send(c,{error:'请先登录'},401);
    let body;try{body=await c.req.json();}catch{return send(c,{error:'无效请求'},400);}
    if(!validConsent(body))return send(c,{error:'请同意当前协议及单独的境外处理说明'},400);
    try{
      const result=await c.env.DB.prepare(`INSERT INTO AccountConsents(user_id,policy_version,terms_accepted_at,transfer_accepted_at)
        SELECT id,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM Users WHERE id=? AND email_verified=1
        ON CONFLICT(user_id) DO UPDATE SET policy_version=excluded.policy_version,
        terms_accepted_at=excluded.terms_accepted_at,transfer_accepted_at=excluded.transfer_accepted_at`).bind(POLICY_VERSION,uid).run();
      if(result.meta.changes!==1)return send(c,{error:'账号不存在'},401);
      return send(c,{success:true,version:POLICY_VERSION});
    }catch{return send(c,{error:'保存协议状态失败'},503);}
  });
  app.post('/api/account/delete',async c=>{
    const uid=id(c);if(!validId(uid))return send(c,{error:'请重新登录'},401);
    let body;try{body=await c.req.json();}catch{return send(c,{error:'无效请求'},400);}
    if(body?.confirm!==true||typeof body.password!=='string'||!body.password||body.password.length>4096)return send(c,{error:'请确认注销并输入当前密码'},400);
    const db=c.env.DB;
    try{
      const now=Date.now(),window=Math.floor(now/900000)*900000;
      const rate=await db.prepare(`INSERT INTO AccountDeleteRate(user_id,window_start,attempts)
        SELECT id,?,1 FROM Users WHERE id=? AND email_verified=1
        ON CONFLICT(user_id) DO UPDATE SET attempts=CASE WHEN window_start<excluded.window_start THEN 1 ELSE attempts+1 END,
          window_start=MAX(window_start,excluded.window_start) RETURNING attempts`).bind(window,uid).first();
      if(!rate)return send(c,{error:'账号不存在或登录失效'},401);
      if(rate.attempts>5)return send(c,{error:'尝试次数过多，请15分钟后重试'},429);
      const user=await db.prepare('SELECT id,password_hash,salt,is_legacy,token_version FROM Users WHERE id=? AND email_verified=1').bind(uid).first();
      if(!user||Number(user.token_version||0)!==Number(c.get('user')?.token_version||0))return send(c,{error:'登录状态已失效'},401);
      const valid=user.is_legacy==1||(user.salt&&user.salt.length>5)
        ?verifyLegacyPassword(body.password,user.salt,user.password_hash):await bcrypt.compare(body.password,user.password_hash);
      if(!valid)return send(c,{error:'当前密码不正确'},403);
      // Guard against concurrent password resets. The BEFORE DELETE trigger
      // performs all associated deletions in this single atomic statement.
      const result=await db.prepare('DELETE FROM Users WHERE id=? AND email_verified=1 AND password_hash=? AND token_version=?').bind(uid,user.password_hash,user.token_version||0).run();
      if(result.meta.changes!==1)return send(c,{error:'账号状态已变化，请重新登录后重试'},409);
      invalidateRegisteredCount(db);
      return send(c,{success:true});
    }catch(e){console.error('[Account deletion] operation failed');return send(c,{error:'注销未确认完成，请重试或联系维护者'},503);}
  });
}
