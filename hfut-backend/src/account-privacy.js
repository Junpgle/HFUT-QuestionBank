export const POLICY_VERSION='2026-12-07-v4';
const rightsPaths=new Set(['/api/account/privacy','/api/account/privacy/withdraw','/api/account/export','/api/account/delete']);
export const isAccountRightsPath=path=>rightsPaths.has(path);
export function privacyStatus(row){
 const withdrawn=!!row?.withdrawn_at&&!row?.resumed_at;
 const accountAccepted=!withdrawn&&row?.policy_version===POLICY_VERSION&&!!row?.terms_accepted_at&&!!row?.transfer_accepted_at;
 const mode=accountAccepted&&['local','cloud'].includes(row?.mode)?row.mode:null;
 const accepted=!!mode;
 return {version:POLICY_VERSION,accountAccepted,accepted,mode,cloudSync:mode==='cloud',shareStats:accepted&&Number(row?.share_stats)===1,statsEpoch:accepted&&Number(row?.share_stats)===1?row.stats_epoch:null,state:withdrawn?'withdrawn':accepted?'accepted':accountAccepted?'pending':row?.policy_version?'outdated':'pending',consent:row?.policy_version?{policy_version:row.policy_version,terms_accepted_at:row.terms_accepted_at,transfer_accepted_at:row.transfer_accepted_at}:null,withdrawal:row?.withdrawn_at?{scope:row.scope,withdrawn_at:row.withdrawn_at,resumed_at:row.resumed_at||null}:null};
}
export async function readPrivacyStatus(db,uid){
 const row=await db.prepare(`SELECT a.policy_version,a.terms_accepted_at,a.transfer_accepted_at,w.scope,w.withdrawn_at,w.resumed_at,p.mode,p.share_stats,p.stats_epoch
 FROM Users u LEFT JOIN AccountConsents a ON a.user_id=u.id
 LEFT JOIN AccountPrivacyWithdrawals w ON w.user_id=u.id LEFT JOIN AccountLearningPreferences p ON p.user_id=u.id WHERE u.id=?`).bind(uid).first();
 return privacyStatus(row);
}
// Fixed sections and columns: never export hashes, login tokens, verification codes or other accounts.
const exportSections={
 profile:['Users','id,username,email,email_verified,created_at','id'],
 consent:['AccountConsents','policy_version,terms_accepted_at,transfer_accepted_at','user_id'],
 withdrawal:['AccountPrivacyWithdrawals','scope,withdrawn_at,resumed_at','user_id'],
 progress:['UserProgress','brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history,updated_at','user_id'],
 learning:['LearningEvents','subject,event_id,payload','user_id'],
 studyTime:['StudyTimeDays','day,payload','user_id'],
 siteSync:['SiteSyncState','payload,version,updated_at','user_id'],
 attempts:['QuestionAttemptReceipts','attempt_id,question_id,question_title,category,is_correct,answer_key','user_id'],
 comments:['Comments','id,question_id,content,created_at','user_id'],
 explanations:['Explanations','id,question_id,content,created_at','user_id'],
 commentLikes:['CommentLikes','comment_id,created_at','user_id'],
 explanationLikes:['ExplanationLikes','explanation_id,created_at','user_id'],
 preferences:['AccountLearningPreferences','mode,share_stats,updated_at','user_id'],
 presence:['UserPresence','last_seen','user_id'],
 bankContributions:['BankContributions','id,name,contributor,question_count,payload,status,pr_number,created_at,updated_at','user_id'],
 privateBanks:['PrivateBanks','bank_id,name,short_name,category,description,icon,question_count,has_ai_explanation,version,is_active,created_at,updated_at','owner_id'],
 privateBankGrants:['PrivateBankGrants','bank_id,invite_id,granted_at,revoked_at','user_id'],
 privateBankCorrections:['PrivateBankCorrections','id,bank_id,question_id,kind,status,bank_version,created_at,updated_at','user_id'],
 corrections:['QuestionCorrections','id,subject,question_id,stem,original,proposed,reason,contributor,status,pr_number,created_at,updated_at','user_id'],
 feedback:['SiteFeedback','id,type,title,description,steps,page_path,environment,contributor,status,issue_number,reply_count,latest_reply_at,replies_json,created_at,updated_at','user_id']
};
export const accountExportSections=Object.keys(exportSections);

export const validConsent=b=>b?.policyVersion===POLICY_VERSION&&b.consent===true&&b.transferConsent===true;
export function consentStatement(db,username,email,code){
  return db.prepare(`INSERT INTO AccountConsents(user_id,policy_version,terms_accepted_at,transfer_accepted_at)
    SELECT id,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM Users
    WHERE username=? AND lower(email)=lower(?) AND email_verified=0 AND verification_code=?
    ON CONFLICT(user_id) DO UPDATE SET policy_version=excluded.policy_version,
      terms_accepted_at=excluded.terms_accepted_at,transfer_accepted_at=excluded.transfer_accepted_at`).bind(POLICY_VERSION,username,email,code);
}
export function registerAccountPrivacyRoutes(app,{bcrypt,verifyLegacyPassword,invalidateRegisteredCount=()=>{},invalidateAuthState=()=>{}}){
  const send=(c,body,status=200)=>{c.header('Cache-Control','no-store');return c.json(body,status);};
  const id=c=>c.get('user')?.id;
  const validId=uid=>Number.isSafeInteger(uid)&&uid>0;
  app.get('/api/account/privacy',async c=>{
    if(!validId(id(c)))return send(c,{error:'请先登录'},401);
    try{
      return send(c,await readPrivacyStatus(c.env.DB,id(c)));
    }catch{return send(c,{error:'暂时无法读取协议状态'},503);}
  });
  app.post('/api/account/privacy',async c=>{
    const uid=id(c);if(!validId(uid))return send(c,{error:'请先登录'},401);
    let body;try{body=await c.req.json();}catch{return send(c,{error:'无效请求'},400);}
    if(body?.policyVersion!==POLICY_VERSION||!['local','cloud'].includes(body.mode)||typeof body.shareStats!=='boolean')return send(c,{error:'请选择学习数据保存方式及统计贡献设置'},400);
    try{
      const db=c.env.DB;
      const previous=await readPrivacyStatus(db,uid);
      if(!previous.accountAccepted&&!validConsent(body))return send(c,{error:'请先确认账号必要处理及单独的境外处理说明'},400);
      const statements=[];
      if(!previous.accountAccepted)statements.push(db.prepare(`INSERT INTO AccountConsents(user_id,policy_version,terms_accepted_at,transfer_accepted_at)
        SELECT id,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM Users WHERE id=? AND email_verified=1
        ON CONFLICT(user_id) DO UPDATE SET policy_version=excluded.policy_version,
        terms_accepted_at=excluded.terms_accepted_at,transfer_accepted_at=excluded.transfer_accepted_at`).bind(POLICY_VERSION,uid),
        db.prepare('UPDATE AccountPrivacyWithdrawals SET resumed_at=CURRENT_TIMESTAMP WHERE user_id=? AND resumed_at IS NULL').bind(uid));
      statements.push(db.prepare(`INSERT INTO AccountLearningPreferences(user_id,mode,share_stats,stats_epoch,updated_at) SELECT id,?,?,?,CURRENT_TIMESTAMP FROM Users WHERE id=? AND email_verified=1 ON CONFLICT(user_id) DO UPDATE SET mode=excluded.mode,share_stats=excluded.share_stats,stats_epoch=CASE WHEN AccountLearningPreferences.share_stats=1 AND excluded.share_stats=1 THEN AccountLearningPreferences.stats_epoch ELSE excluded.stats_epoch END,updated_at=excluded.updated_at`).bind(body.mode,body.shareStats?1:0,body.shareStats?crypto.randomUUID():null,uid));
      const index=statements.length-1;
      if(body.mode==='local')statements.push(db.prepare('DELETE FROM UserPresence WHERE user_id=?').bind(uid));
      const results=await db.batch(statements);
      if(results[index].meta.changes!==1)return send(c,{error:'账号不存在'},401);
      invalidateAuthState(uid);
      return send(c,{success:true,...await readPrivacyStatus(db,uid)});
    }catch{return send(c,{error:'保存协议状态失败'},503);}
  });
  app.post('/api/account/privacy/withdraw',async c=>{
    const uid=id(c);if(!validId(uid))return send(c,{error:'请先登录'},401);
    let body;try{body=await c.req.json();}catch{return send(c,{error:'无效请求'},400);}
    if(body?.confirm!==true||!['all','transfer'].includes(body.scope))return send(c,{error:'请确认撤回范围'},400);
    try{
      const db=c.env.DB;
      const [result]=await db.batch([
        db.prepare(`INSERT INTO AccountPrivacyWithdrawals(user_id,scope,withdrawn_at,resumed_at)
          SELECT id,?,CURRENT_TIMESTAMP,NULL FROM Users WHERE id=? AND email_verified=1
          ON CONFLICT(user_id) DO UPDATE SET
            scope=CASE WHEN resumed_at IS NULL AND scope='all' THEN 'all' ELSE excluded.scope END,
            withdrawn_at=CASE WHEN resumed_at IS NULL THEN withdrawn_at ELSE excluded.withdrawn_at END,resumed_at=NULL`).bind(body.scope,uid),
        db.prepare('DELETE FROM UserPresence WHERE user_id=?').bind(uid),
        db.prepare('DELETE FROM AccountLearningPreferences WHERE user_id=?').bind(uid),
        db.prepare("UPDATE BankContributions SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status IN ('pending','processing')").bind(uid),
        db.prepare("DELETE FROM BankContributionChunks WHERE contribution_id IN (SELECT id FROM BankContributions WHERE user_id=? AND status='cancelled')").bind(uid),
        db.prepare("UPDATE QuestionCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status IN ('pending','processing')").bind(uid),
        db.prepare("UPDATE SiteFeedback SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status IN ('pending','processing')").bind(uid),
        db.prepare("UPDATE PrivateBankCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND status='open'").bind(uid)
      ]);
      if(result.meta.changes!==1)return send(c,{error:'账号不存在'},401);
      invalidateAuthState(uid);
      return send(c,{success:true,...await readPrivacyStatus(db,uid)});
    }catch{return send(c,{error:'撤回未确认成功，请重试'},503);}
  });
  app.get('/api/account/export',async c=>{
    const uid=id(c);if(!validId(uid))return send(c,{error:'请先登录'},401);
    const section=c.req.query('section');
    if(!section)return send(c,{sections:accountExportSections});
    if(!Object.hasOwn(exportSections,section))return send(c,{error:'无效导出类别'},400);
    const cursor=Number(c.req.query('cursor')||0);
    if(!Number.isSafeInteger(cursor)||cursor<0)return send(c,{error:'无效游标'},400);
    const [table,cols,owner]=exportSections[section];
    const pageSize=section==='bankContributions'?2:25;
    try{
      const result=await c.env.DB.prepare('SELECT rowid AS export_cursor,'+cols+' FROM '+table+' WHERE '+owner+'=? AND rowid>? ORDER BY rowid LIMIT ?').bind(uid,cursor,pageSize).all();
      const rows=result.results||[];
      let items=rows.map(({export_cursor,...row})=>row);
      if(section==='bankContributions'&&rows.length){
        const chunkResults=await c.env.DB.batch(rows.map(row=>c.env.DB.prepare(
          'SELECT chunk_index,question_count,payload,payload_bytes,sha256 FROM BankContributionChunks WHERE contribution_id=? ORDER BY chunk_index'
        ).bind(row.id)));
        items=items.map((row,index)=>({...row,chunks:chunkResults[index]?.results||[]}));
      }
      if(section==='privateBanks'&&rows.length){
        const listingResults=await c.env.DB.batch(rows.map(row=>c.env.DB.prepare(
          'SELECT listed,trial_enabled,trial_count,contact,creator_label FROM PrivateBankListings WHERE bank_id=?'
        ).bind(row.bank_id)));
        items=items.map((row,index)=>({...row,listing:listingResults[index]?.results?.[0]||null}));
      }
      return send(c,{section,items,nextCursor:rows.length===pageSize?rows.at(-1).export_cursor:null});
    }catch{return send(c,{error:'数据导出失败，请重试'},503);}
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
      const result=await db.prepare('DELETE FROM Users WHERE id=? AND email_verified=1 AND password_hash=? AND COALESCE(token_version,0)=?').bind(uid,user.password_hash,user.token_version||0).run();
      if(result.meta.changes!==1)return send(c,{error:'账号状态已变化，请重新登录后重试'},409);
      invalidateAuthState(uid);
      invalidateRegisteredCount(db);
      return send(c,{success:true});
    }catch(e){console.error('[Account deletion] operation failed');return send(c,{error:'注销未确认完成，请重试或联系维护者'},503);}
  });
}
