const BANK_ID=/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
const INVITE_CODE=/^QB-[A-F0-9]{32}$/;

const send=(c,body,status=200)=>{
  c.header('Cache-Control','no-store');
  c.header('Pragma','no-cache');
  return c.json(body,status);
};
const parseJson=(raw,fallback)=>{try{return JSON.parse(raw||'');}catch{return fallback;}};

export function privateBankSubjectId(bankId){
  return typeof bankId==='string'&&BANK_ID.test(bankId)?'private-'+bankId:null;
}
export function privateBankIdFromSubject(subject){
  if(typeof subject!=='string'||!subject.startsWith('private-'))return null;
  const id=subject.slice(8);
  return BANK_ID.test(id)?id:null;
}
export function privateBankQuestionBelongs(subject,questionId){
  const bankId=privateBankIdFromSubject(subject);
  if(!bankId||typeof questionId!=='string')return false;
  const prefix='PRV-'+bankId+'-Q';
  return questionId.startsWith(prefix)&&/^[1-9][0-9]*$/.test(questionId.slice(prefix.length));
}
export async function hashPrivateInviteCode(code){
  const bytes=new TextEncoder().encode(String(code||''));
  const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function normalizeCode(value){
  if(typeof value!=='string'||value.length>80)return '';
  return value.trim().replace(/\s+/g,'').toUpperCase();
}
function bankMeta(row){
  return {
    id:privateBankSubjectId(row.bank_id),
    bankId:row.bank_id,
    privateBank:true,
    name:row.name,
    shortName:row.short_name||row.name,
    category:row.category||'其他',
    description:row.description||'邀请码解锁 · 私有题库',
    icon:row.icon||'🔒',
    questionCount:Number(row.question_count)||0,
    version:Number(row.version)||1,
    lectures:parseJson(row.lectures_json,[])
  };
}
async function getActiveGrant(db,uid,bankId){
  return db.prepare('SELECT 1 AS ok FROM PrivateBankGrants WHERE user_id=? AND bank_id=? AND revoked_at IS NULL').bind(uid,bankId).first();
}
async function checkRedeemLimit(c,uid){
  const limiter=c.env.QBANK_PRIVATE_BANK_REDEEM_LIMIT;
  if(!limiter)return send(c,{error:'邀请码服务配置不完整，请联系维护者'},503);
  const ip=String(c.req.header('CF-Connecting-IP')||'unknown').slice(0,80);
  try{
    const result=await limiter.limit({key:'qbank:private-bank:redeem:'+uid+':'+ip});
    if(result?.success)return null;
    c.header('Retry-After','60');
    return send(c,{error:'邀请码尝试过于频繁，请稍后再试'},429);
  }catch{
    c.header('Retry-After','60');
    return send(c,{error:'邀请码服务暂时不可用，请稍后重试'},503);
  }
}

export function registerPrivateBankRoutes(app){
  app.get('/api/private-banks',async c=>{
    const uid=c.get('user')?.id;
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    try{
      const result=await c.env.DB.prepare(
        'SELECT b.bank_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.version,b.lectures_json '+
        'FROM PrivateBankGrants g JOIN PrivateBanks b ON b.bank_id=g.bank_id '+
        'WHERE g.user_id=? AND g.revoked_at IS NULL AND b.is_active=1 ORDER BY g.granted_at DESC'
      ).bind(uid).all();
      return send(c,{success:true,banks:(result.results||[]).map(bankMeta)});
    }catch(e){
      console.error('[private bank list]',e);
      return send(c,{error:'私有题库列表暂时不可用'},503);
    }
  });

  app.post('/api/private-banks/redeem',async c=>{
    const uid=c.get('user')?.id;
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRedeemLimit(c,uid);
    if(limited)return limited;
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    const code=normalizeCode(body?.code);
    if(!INVITE_CODE.test(code))return send(c,{error:'邀请码格式不正确'},400);
    try{
      const db=c.env.DB,codeHash=await hashPrivateInviteCode(code);
      const invite=await db.prepare(
        'SELECT i.invite_id,i.bank_id,i.revoked_at,i.expires_at,i.max_uses,i.used_count,'+
        'b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.version,b.lectures_json '+
        'FROM PrivateInviteCodes i JOIN PrivateBanks b ON b.bank_id=i.bank_id '+
        'WHERE i.code_hash=? AND b.is_active=1'
      ).bind(codeHash).first();
      if(!invite)return send(c,{error:'邀请码无效或对应题库已停用'},404);
      if(await getActiveGrant(db,uid,invite.bank_id)){
        return send(c,{success:true,alreadyUnlocked:true,bank:bankMeta(invite)});
      }
      const now=new Date().toISOString();
      const results=await db.batch([
        db.prepare(
          'UPDATE PrivateInviteCodes SET used_count=used_count+1 WHERE invite_id=? AND revoked_at IS NULL '+
          'AND (expires_at IS NULL OR expires_at>?) AND (max_uses IS NULL OR used_count<max_uses) '+
          'AND NOT EXISTS(SELECT 1 FROM PrivateBankGrants WHERE user_id=? AND bank_id=? AND revoked_at IS NULL)'
        ).bind(invite.invite_id,now,uid,invite.bank_id),
        db.prepare(
          'INSERT INTO PrivateBankGrants(user_id,bank_id,invite_id,granted_at,revoked_at) '+
          'SELECT ?,?,?,?,NULL WHERE changes()=1 '+
          'ON CONFLICT(user_id,bank_id) DO UPDATE SET invite_id=excluded.invite_id,granted_at=excluded.granted_at,revoked_at=NULL'
        ).bind(uid,invite.bank_id,invite.invite_id,now)
      ]);
      if(Number(results?.[0]?.meta?.changes)!==1){
        if(await getActiveGrant(db,uid,invite.bank_id)){
          return send(c,{success:true,alreadyUnlocked:true,bank:bankMeta(invite)});
        }
        return send(c,{error:'邀请码已失效、过期或兑换次数已用完'},409);
      }
      return send(c,{success:true,alreadyUnlocked:false,bank:bankMeta(invite)});
    }catch(e){
      console.error('[private bank redeem]',e);
      return send(c,{error:'邀请码兑换暂时失败，请稍后重试'},503);
    }
  });

  app.get('/api/private-banks/:bankId',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或无权访问'},404);
    try{
      const row=await c.env.DB.prepare(
        'SELECT b.* FROM PrivateBanks b JOIN PrivateBankGrants g ON g.bank_id=b.bank_id '+
        'WHERE b.bank_id=? AND b.is_active=1 AND g.user_id=? AND g.revoked_at IS NULL'
      ).bind(bankId,uid).first();
      if(!row)return send(c,{error:'题库不存在或无权访问'},404);
      const payload=parseJson(row.payload_json,null);
      if(!payload||payload.schemaVersion!==1||!Array.isArray(payload.questions)||!Array.isArray(payload.lectures)){
        return send(c,{error:'私有题库数据暂时不可用'},503);
      }
      return send(c,{success:true,bank:bankMeta(row),payload});
    }catch(e){
      console.error('[private bank read]',e);
      return send(c,{error:'私有题库读取失败，请稍后重试'},503);
    }
  });
}
).test(questionId);
}
export async function hashPrivateInviteCode(code){
  const bytes=new TextEncoder().encode(String(code||''));
  const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function normalizeCode(value){
  if(typeof value!=='string'||value.length>80)return '';
  return value.trim().replace(/\s+/g,'').toUpperCase();
}
function bankMeta(row){
  return {
    id:privateBankSubjectId(row.bank_id),
    bankId:row.bank_id,
    privateBank:true,
    name:row.name,
    shortName:row.short_name||row.name,
    category:row.category||'其他',
    description:row.description||'邀请码解锁 · 私有题库',
    icon:row.icon||'🔒',
    questionCount:Number(row.question_count)||0,
    version:Number(row.version)||1,
    lectures:parseJson(row.lectures_json,[])
  };
}
async function getActiveGrant(db,uid,bankId){
  return db.prepare('SELECT 1 AS ok FROM PrivateBankGrants WHERE user_id=? AND bank_id=? AND revoked_at IS NULL').bind(uid,bankId).first();
}
async function checkRedeemLimit(c,uid){
  const limiter=c.env.QBANK_PRIVATE_BANK_REDEEM_LIMIT;
  if(!limiter)return null;
  const ip=String(c.req.header('CF-Connecting-IP')||'unknown').slice(0,80);
  try{
    const result=await limiter.limit({key:'qbank:private-bank:redeem:'+uid+':'+ip});
    if(result?.success)return null;
    c.header('Retry-After','60');
    return send(c,{error:'邀请码尝试过于频繁，请稍后再试'},429);
  }catch{
    c.header('Retry-After','60');
    return send(c,{error:'邀请码服务暂时不可用，请稍后重试'},503);
  }
}

export function registerPrivateBankRoutes(app){
  app.get('/api/private-banks',async c=>{
    const uid=c.get('user')?.id;
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    try{
      const result=await c.env.DB.prepare(
        'SELECT b.bank_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.version,b.lectures_json '+
        'FROM PrivateBankGrants g JOIN PrivateBanks b ON b.bank_id=g.bank_id '+
        'WHERE g.user_id=? AND g.revoked_at IS NULL AND b.is_active=1 ORDER BY g.granted_at DESC'
      ).bind(uid).all();
      return send(c,{success:true,banks:(result.results||[]).map(bankMeta)});
    }catch(e){
      console.error('[private bank list]',e);
      return send(c,{error:'私有题库列表暂时不可用'},503);
    }
  });

  app.post('/api/private-banks/redeem',async c=>{
    const uid=c.get('user')?.id;
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRedeemLimit(c,uid);
    if(limited)return limited;
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    const code=normalizeCode(body?.code);
    if(!INVITE_CODE.test(code))return send(c,{error:'邀请码格式不正确'},400);
    try{
      const db=c.env.DB,codeHash=await hashPrivateInviteCode(code);
      const invite=await db.prepare(
        'SELECT i.invite_id,i.bank_id,i.revoked_at,i.expires_at,i.max_uses,i.used_count,'+
        'b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.version,b.lectures_json '+
        'FROM PrivateInviteCodes i JOIN PrivateBanks b ON b.bank_id=i.bank_id '+
        'WHERE i.code_hash=? AND b.is_active=1'
      ).bind(codeHash).first();
      if(!invite)return send(c,{error:'邀请码无效或对应题库已停用'},404);
      if(await getActiveGrant(db,uid,invite.bank_id)){
        return send(c,{success:true,alreadyUnlocked:true,bank:bankMeta(invite)});
      }
      const now=new Date().toISOString();
      const results=await db.batch([
        db.prepare(
          'UPDATE PrivateInviteCodes SET used_count=used_count+1 WHERE invite_id=? AND revoked_at IS NULL '+
          'AND (expires_at IS NULL OR expires_at>?) AND (max_uses IS NULL OR used_count<max_uses) '+
          'AND NOT EXISTS(SELECT 1 FROM PrivateBankGrants WHERE user_id=? AND bank_id=? AND revoked_at IS NULL)'
        ).bind(invite.invite_id,now,uid,invite.bank_id),
        db.prepare(
          'INSERT INTO PrivateBankGrants(user_id,bank_id,invite_id,granted_at,revoked_at) '+
          'SELECT ?,?,?,?,NULL WHERE changes()=1 '+
          'ON CONFLICT(user_id,bank_id) DO UPDATE SET invite_id=excluded.invite_id,granted_at=excluded.granted_at,revoked_at=NULL'
        ).bind(uid,invite.bank_id,invite.invite_id,now)
      ]);
      if(Number(results?.[0]?.meta?.changes)!==1){
        if(await getActiveGrant(db,uid,invite.bank_id)){
          return send(c,{success:true,alreadyUnlocked:true,bank:bankMeta(invite)});
        }
        return send(c,{error:'邀请码已失效、过期或兑换次数已用完'},409);
      }
      return send(c,{success:true,alreadyUnlocked:false,bank:bankMeta(invite)});
    }catch(e){
      console.error('[private bank redeem]',e);
      return send(c,{error:'邀请码兑换暂时失败，请稍后重试'},503);
    }
  });

  app.get('/api/private-banks/:bankId',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或无权访问'},404);
    try{
      const row=await c.env.DB.prepare(
        'SELECT b.* FROM PrivateBanks b JOIN PrivateBankGrants g ON g.bank_id=b.bank_id '+
        'WHERE b.bank_id=? AND b.is_active=1 AND g.user_id=? AND g.revoked_at IS NULL'
      ).bind(bankId,uid).first();
      if(!row)return send(c,{error:'题库不存在或无权访问'},404);
      const payload=parseJson(row.payload_json,null);
      if(!payload||payload.schemaVersion!==1||!Array.isArray(payload.questions)||!Array.isArray(payload.lectures)){
        return send(c,{error:'私有题库数据暂时不可用'},503);
      }
      return send(c,{success:true,bank:bankMeta(row),payload});
    }catch(e){
      console.error('[private bank read]',e);
      return send(c,{error:'私有题库读取失败，请稍后重试'},503);
    }
  });
}
