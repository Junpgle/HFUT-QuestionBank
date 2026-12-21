import {validateTypedCorrection} from '../../hfut-quiz_cf/src/utils/correctionContract.js';

const BANK_ID=/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
const CORRECTION_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INVITE_CODE=/^QB-[A-F0-9]{32}$/;
const SESSION_ID=/^[A-Za-z0-9_-]{32}$/;
const MAX_PAYLOAD_BYTES=1_750_000;
const encoder=new TextEncoder();
const OFFLINE_LEASE_MS=54*60*60*1000;
const OFFLINE_SIGNING_KV_KEY='qbank:private-bank:offline-signing-key:v1';
const OFFLINE_SIGNING_INFO=encoder.encode('qbank-private-bank:offline-signing-key-wrap:v1');
const SERVER_ECDH_PUBLIC_KEY=Object.freeze({
  kty:'EC',
  crv:'P-256',
  x:'nKEmHB9MvlACopHdVx-dbjZnprXmYZpBpJYF6-lRiIU',
  y:'eb7a4326BmL_m29v22lHFHpDNOQNYGgW6jB6Doq9H4s',
  ext:true
});
const MAX_OWNED_BANKS_PER_USER=50;
const MAX_INVITES_PER_BANK=100;
const MAX_CORRECTION_BODY_BYTES=160_000;
const MAX_CORRECTION_PAYLOAD_BYTES=125_000;
const MAX_UPLOAD_BODY_BYTES=3_500_000;
const MAX_DEFAULT_BODY_BYTES=64_000;
const PINNED_SIGNING_KEY_ID='pinned-v1';
const WRITE_SCOPES=new Set(['write','redeem','invite','manage','listing-write','correction-write']);
const PUBLIC_SCOPES=new Set(['public-catalog','public-trial']);
const offlineSigningKeyCache=new WeakMap();
const pinnedSigningKeyCache=new Map();

async function readBoundedJson(c,maxBytes=MAX_DEFAULT_BODY_BYTES){
  const len=Number(c.req.header('Content-Length')||0);
  if(len>maxBytes){const err=new Error('请求体过大');err.status=413;throw err;}
  if(typeof c.req.text!=='function')return c.req.json();
  const raw=await c.req.text();
  if(encoder.encode(raw).length>maxBytes){const err=new Error('请求体过大');err.status=413;throw err;}
  return JSON.parse(raw);
}

const send=(c,body,status=200)=>{
  c.header('Cache-Control','no-store');
  c.header('Pragma','no-cache');
  c.header('Vary','Authorization');
  return c.json(body,status);
};
const sendPublic=(c,body,status=200)=>{
  c.header('Cache-Control','public, max-age=60');
  c.header('Vary','Origin');
  return c.json(body,status);
};
const normalizePrivateAnswerKey=(value,isCorrect)=>!isCorrect&&typeof value==='string'&&/^[A-Z]{1,26}$/.test(value)?[...new Set(value)].sort().join(''):null;

const parseJson=(raw,fallback)=>{try{return JSON.parse(raw||'');}catch{return fallback;}};
const asBytes=value=>{
  // D1's Worker binding returns BLOB columns as arrays of byte values.
  if(Array.isArray(value)){
    if(!value.every(byte=>Number.isInteger(byte)&&byte>=0&&byte<=255))throw new Error('题库二进制数据格式不正确');
    return Uint8Array.from(value);
  }
  if(value instanceof Uint8Array)return value;
  if(value instanceof ArrayBuffer)return new Uint8Array(value);
  if(ArrayBuffer.isView(value))return new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
  // D1 BLOB values may cross a runtime realm boundary, making instanceof ArrayBuffer false.
  const tag=value&&typeof value==='object'?Object.prototype.toString.call(value):'';
  if(tag==='[object ArrayBuffer]'||tag==='[object SharedArrayBuffer]')return new Uint8Array(value);
  if(typeof value==='string')return new TextEncoder().encode(value);
  return new Uint8Array();
};
const toBase64=bytes=>{
  const input=asBytes(bytes);
  let binary='';
  for(let i=0;i<input.length;i+=0x8000)binary+=String.fromCharCode(...input.subarray(i,i+0x8000));
  return btoa(binary);
};
const fromBase64=value=>{
  if(typeof value!=='string'||value.length>3_000_000||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw new Error('加密数据格式不正确');
  const binary=atob(value);
  return Uint8Array.from(binary,char=>char.charCodeAt(0));
};
const fromBase64Url=value=>{
  if(typeof value!=='string'||!/^[A-Za-z0-9_-]{80,100}$/.test(value))throw new Error('临时公钥格式不正确');
  const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
  const bytes=fromBase64(normalized+'='.repeat((4-normalized.length%4)%4));
  if(bytes.length!==65||bytes[0]!==4)throw new Error('临时公钥格式不正确');
  return bytes;
};
const toBase64Url=bytes=>toBase64(bytes).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const uploadInfo=(bankId,version)=>encoder.encode('qbank-private-bank:upload:v1:'+bankId+':'+version);
const uploadKeyAad=(bankId,version)=>encoder.encode('qbank-private-bank:upload-key:v1:'+bankId+':'+version);
const downloadInfo=(bankId,version,sessionId,expiresAt)=>encoder.encode('qbank-private-bank:download:v1:'+bankId+':'+version+':'+sessionId+':'+expiresAt);
const downloadKeyAad=(bankId,version,sessionId,expiresAt)=>encoder.encode('qbank-private-bank:download-key:v1:'+bankId+':'+version+':'+sessionId+':'+expiresAt);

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
  const bytes=encoder.encode(String(code||''));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
async function hashText(value){
  const digest=await crypto.subtle.digest('SHA-256',encoder.encode(String(value)));
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function normalizeCode(value){
  if(typeof value!=='string'||value.length>80)return '';
  return value.trim().replace(/\s+/g,'').toUpperCase();
}
function bankMeta(row,uid){
  const owner=Number(row.owner_id)===Number(uid);
  return {
    id:privateBankSubjectId(row.bank_id),
    bankId:row.bank_id,
    privateBank:true,
    owner,
    role:owner?'owner':'unlocked',
    name:row.name,
    shortName:row.short_name||row.name,
    category:row.category||'其他',
    description:row.description||'私有题库 · 邀请码解锁',
    icon:row.icon||'🔒',
    questionCount:Number(row.question_count)||0,
    hasAiExplanation:Number(row.has_ai_explanation)===1,
    version:Number(row.version)||1,
    updatedAt:row.updated_at||null,
    grantCount:owner?Number(row.grant_count)||0:undefined,
    openCorrectionCount:owner?Number(row.open_correction_count)||0:undefined
  };
}
function validateMetadata(body){
  const raw=body?.metadata;
  if(!raw||typeof raw!=='object')throw new Error('题库信息不完整');
  const name=String(raw.name||'').trim();
  const category=String(raw.category||'其他').trim();
  const shortName=String(raw.shortName||name).trim();
  const description=String(raw.description||'').trim();
  const icon=String(raw.icon||'🔒').trim();
  const questionCount=Number(raw.questionCount);
  const hasAiExplanation=raw.hasAiExplanation===true;
  if(!name||name.length>100||!category||category.length>60||!shortName||shortName.length>60||description.length>300||icon.length>16)throw new Error('题库名称、分类、简介或图标不符合要求');
  if(!Number.isSafeInteger(questionCount)||questionCount<1||questionCount>10000)throw new Error('题目数量不合法');
  return {name,category,shortName,description,icon,questionCount,hasAiExplanation};
}
function decodeCryptoUpload(body){
  const raw=body?.crypto;
  if(!raw||raw.encryptionVersion!==1)throw new Error('不支持的题库加密版本');
  const publicKey=fromBase64Url(raw.clientPublicKey);
  const salt=fromBase64(raw.salt),wrapIv=fromBase64(raw.wrapIv),wrappedKey=fromBase64(raw.wrappedKey);
  const payloadIv=fromBase64(raw.payloadIv),ciphertext=fromBase64(raw.ciphertext);
  const payloadBytes=Number(raw.payloadBytes);
  if(salt.length!==16||wrapIv.length!==12||wrappedKey.length!==48||payloadIv.length!==12)throw new Error('加密参数长度不正确');
  if(!Number.isSafeInteger(payloadBytes)||payloadBytes<2||payloadBytes>MAX_PAYLOAD_BYTES||ciphertext.length!==payloadBytes+16)throw new Error('加密题库大小不正确');
  return {publicKey,salt,wrapIv,wrappedKey,payloadIv,ciphertext,payloadBytes};
}
async function getServerPrivateKey(env){
  const binding=env.QBANK_PRIVATE_BANK_ECDH_PRIVATE_KEY;
  if(binding?.type==='private'&&binding.algorithm?.name==='ECDH'&&binding.algorithm?.namedCurve==='P-256'&&binding.usages?.includes('deriveBits'))return binding;
  if(typeof binding!=='string'||binding.length>2048)throw new Error('私有题库加密密钥未配置');
  const pkcs8=fromBase64(binding);
  try{
    return await crypto.subtle.importKey(
      'pkcs8',
      pkcs8,
      {name:'ECDH',namedCurve:'P-256'},
      false,
      ['deriveBits']
    );
  }finally{pkcs8.fill(0);}
}
async function deriveWrappingKeyFromPublicKey(privateKey,remotePublic,salt,info){
  const shared=await crypto.subtle.deriveBits({name:'ECDH',public:remotePublic},privateKey,256);
  const material=await crypto.subtle.importKey('raw',shared,'HKDF',false,['deriveKey']);
  new Uint8Array(shared).fill(0);
  return crypto.subtle.deriveKey(
    {name:'HKDF',hash:'SHA-256',salt,info},
    material,
    {name:'AES-GCM',length:256},
    false,
    ['encrypt','decrypt']
  );
}
async function deriveWrappingKey(privateKey,remotePublicBytes,salt,info){
  const remotePublic=await crypto.subtle.importKey('raw',remotePublicBytes,{name:'ECDH',namedCurve:'P-256'},false,[]);
  return deriveWrappingKeyFromPublicKey(privateKey,remotePublic,salt,info);
}
async function getOfflineSigningKey(env,serverPrivateKey){
  const pinnedRaw=env.QBANK_PRIVATE_BANK_OFFLINE_SIGNING_PRIVATE_KEY;
  if(typeof pinnedRaw==='string'&&pinnedRaw.trim()&&pinnedRaw.length<=2048){
    let cachedPinned=pinnedSigningKeyCache.get(pinnedRaw);
    if(!cachedPinned){
      cachedPinned=(async()=>{
        const pkcs8=fromBase64(pinnedRaw.trim());
        try{
          const privateKey=await crypto.subtle.importKey('pkcs8',pkcs8,{name:'ECDSA',namedCurve:'P-256'},true,['sign']);
          const jwk=await crypto.subtle.exportKey('jwk',privateKey);
          const publicKey={kty:'EC',crv:'P-256',x:jwk.x,y:jwk.y,ext:true};
          const signingKey=await crypto.subtle.importKey('pkcs8',pkcs8,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
          return {privateKey:signingKey,publicKey,keyId:PINNED_SIGNING_KEY_ID};
        }finally{pkcs8.fill(0);}
      })();
      pinnedSigningKeyCache.set(pinnedRaw,cachedPinned);
      cachedPinned.catch(()=>pinnedSigningKeyCache.delete(pinnedRaw));
    }
    return cachedPinned;
  }
  const kv=env.RESOURCE_GUARD;
  if(!kv||typeof kv.get!=='function'||typeof kv.put!=='function')throw new Error('私有题库离线授权存储未配置');
  let cached=offlineSigningKeyCache.get(kv);
  if(!cached){
    cached=(async()=>{
      const serverPublic=await crypto.subtle.importKey('jwk',SERVER_ECDH_PUBLIC_KEY,{name:'ECDH',namedCurve:'P-256'},false,[]);
      let stored=await kv.get(OFFLINE_SIGNING_KV_KEY,'json');
      if(typeof stored==='string'){try{stored=JSON.parse(stored);}catch{stored=null;}}
      if(stored?.v===1&&stored.salt&&stored.iv&&stored.ciphertext&&stored.publicKey){
        try{
          const salt=fromBase64(stored.salt),iv=fromBase64(stored.iv),ciphertext=fromBase64(stored.ciphertext);
          if(salt.length!==16||iv.length!==12||ciphertext.length<64)throw new Error('离线签名密钥密文长度无效');
          const wrappingKey=await deriveWrappingKeyFromPublicKey(serverPrivateKey,serverPublic,salt,OFFLINE_SIGNING_INFO);
          const pkcs8=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:OFFLINE_SIGNING_INFO},wrappingKey,ciphertext);
          try{
            const privateKey=await crypto.subtle.importKey('pkcs8',pkcs8,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
            const publicKey=stored.publicKey;
            if(publicKey?.kty!=='EC'||publicKey?.crv!=='P-256'||typeof publicKey.x!=='string'||typeof publicKey.y!=='string'||publicKey.d)throw new Error('离线签名公钥无效');
            return {privateKey,publicKey};
          }finally{new Uint8Array(pkcs8).fill(0);}
        }catch(error){
          console.warn('[private bank offline signing key] stored key unavailable; rotate',error?.name||'Error');
        }
      }
      const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
      const pkcs8=new Uint8Array(await crypto.subtle.exportKey('pkcs8',pair.privateKey));
      try{
        const publicKey=await crypto.subtle.exportKey('jwk',pair.publicKey);
        const salt=crypto.getRandomValues(new Uint8Array(16));
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const wrappingKey=await deriveWrappingKeyFromPublicKey(serverPrivateKey,serverPublic,salt,OFFLINE_SIGNING_INFO);
        const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:OFFLINE_SIGNING_INFO},wrappingKey,pkcs8);
        await kv.put(OFFLINE_SIGNING_KV_KEY,JSON.stringify({
          v:1,
          salt:toBase64(salt),
          iv:toBase64(iv),
          ciphertext:toBase64(new Uint8Array(ciphertext)),
          publicKey
        }));
        const privateKey=await crypto.subtle.importKey('pkcs8',pkcs8,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
        return {privateKey,publicKey};
      }finally{pkcs8.fill(0);}
    })();
    offlineSigningKeyCache.set(kv,cached);
    cached.catch(()=>offlineSigningKeyCache.delete(kv));
  }
  return cached;
}
async function issueOfflineLease(env,serverPrivateKey,{bankId,userId,version,deviceId}){
  const signer=await getOfflineSigningKey(env,serverPrivateKey);
  const issuedAt=Date.now();
  const payload={iss:'qbank-private-bank',v:1,bankId,userId:Number(userId),version:Number(version),deviceId,issuedAt,expiresAt:issuedAt+OFFLINE_LEASE_MS};
  const encoded=toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signer.privateKey,encoder.encode(encoded));
  return {token:encoded+'.'+toBase64Url(new Uint8Array(signature)),publicKey:signer.publicKey,...(signer.keyId?{keyId:signer.keyId}:{})};
}
async function deviceIdForPublicKey(publicKeyBytes){
  const digest=await crypto.subtle.digest('SHA-256',publicKeyBytes);
  return toBase64Url(new Uint8Array(digest));
}
async function getActiveGrant(db,uid,bankId){
  return db.prepare('SELECT 1 AS ok FROM PrivateBankGrants WHERE user_id=? AND bank_id=? AND revoked_at IS NULL').bind(uid,bankId).first();
}
async function getAccessibleBank(db,uid,bankId){
  return db.prepare(
    'SELECT b.* FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND '+
    '(b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))'
  ).bind(bankId,uid,uid).first();
}
async function getAccessibleBankVersion(db,uid,bankId){
  return db.prepare(
    'SELECT b.bank_id,b.version,b.question_count FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND '+
    '(b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))'
  ).bind(bankId,uid,uid).first();
}
async function hasAccessibleBank(db,uid,bankId){
  return db.prepare(
    'SELECT 1 AS ok FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND '+
    '(b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))'
  ).bind(bankId,uid,uid).first();
}
async function getOwnedBank(db,uid,bankId){
  return db.prepare('SELECT bank_id,owner_id,version,is_active FROM PrivateBanks WHERE bank_id=? AND owner_id=? AND is_active=1').bind(bankId,uid).first();
}
async function checkRateLimit(c,scope){
  const isWrite=WRITE_SCOPES.has(scope);
  const isPublic=PUBLIC_SCOPES.has(scope);
  const limiter=isWrite
    ?c.env.QBANK_PRIVATE_BANK_WRITE_LIMIT
    :isPublic
      ?(c.env.QBANK_PRIVATE_BANK_PUBLIC_LIMIT||c.env.QBANK_PRIVATE_BANK_WRITE_LIMIT)
      :(c.env.QBANK_PRIVATE_BANK_READ_LIMIT||c.env.QBANK_PRIVATE_BANK_WRITE_LIMIT);
  if(!limiter)return send(c,{error:'私有题库限流服务未配置，请联系维护者'},503);
  const uid=c.get('user')?.id;
  const ip=String(c.req.header('CF-Connecting-IP')||'unknown').slice(0,80);
  const key=isPublic
    ?'qbank:private-bank:public:'+ip
    :isWrite
      ?'qbank:private-bank:user:'+uid
      :'qbank:private-bank:read:'+uid;
  try{
    const result=await limiter.limit({key});
    if(result?.success)return null;
    c.header('Retry-After','60');
    return send(c,{error:'操作过于频繁，请稍后再试'},429);
  }catch{
    c.header('Retry-After','60');
    return send(c,{error:'私有题库限流服务暂时不可用，请稍后重试'},503);
  }
}
function inviteCode(){
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  return 'QB-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function normalizeExpiry(value){
  if(value===null||value===undefined||value==='')return null;
  const date=new Date(value);
  if(!Number.isFinite(date.getTime())||date.getTime()<=Date.now())throw new Error('有效期必须是未来时间');
  return date.toISOString();
}
function normalizeMaxUses(value,type){
  if(type==='dynamic')return 1;
  if(value===null||value===undefined||value==='')return null;
  const count=Number(value);
  if(!Number.isSafeInteger(count)||count<1||count>10000)throw new Error('使用人数上限须为 1 至 10000');
  return count;
}
async function saveBank(c,bankId,updating,parsedBody=null){
  const uid=c.get('user')?.id;
  if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
  const limited=await checkRateLimit(c,'write');
  if(limited)return limited;
  if(!BANK_ID.test(bankId||''))return send(c,{error:'题库编号不合法'},400);
  let body=parsedBody;
  if(!body){
    try{body=await readBoundedJson(c,MAX_UPLOAD_BODY_BYTES);}
    catch(err){return send(c,{error:err?.status===413?'题库请求体过大':'请求格式无效'},err?.status===413?413:400);}
  }
  let metadata,cryptoData,version,preserveQuestionIds=[];
  try{
    metadata=validateMetadata(body);
    cryptoData=decodeCryptoUpload(body);
    version=Number(body.version);
    if(!Number.isSafeInteger(version)||version<1)throw new Error('题库版本不合法');
    if(updating){
      const supplied=Array.isArray(body.preserveQuestionIds)?body.preserveQuestionIds:[];
      if(supplied.length>metadata.questionCount||supplied.length>10000)throw new Error('保留的历史题目映射数量不正确');
      const prefix='PRV-'+bankId+'-Q',seen=new Set();
      for(const id of supplied){
        if(typeof id!=='string'||!id.startsWith(prefix)||! /^[1-9][0-9]*$/.test(id.slice(prefix.length)))throw new Error('历史题目映射包含无效题号');
        const suffix=id.slice(prefix.length);
        // Private question IDs are stable opaque numeric IDs, not question ordinals.
        if(suffix.length>20||seen.has(id))throw new Error('历史题目映射重复或格式不正确');
        seen.add(id);
      }
      preserveQuestionIds=[...seen];
    }
  }catch(error){return send(c,{error:error.message},400);}
  const db=c.env.DB;
  try{
    const existing=await db.prepare('SELECT bank_id,owner_id,version,is_active FROM PrivateBanks WHERE bank_id=?').bind(bankId).first();
    if(updating){
      if(!existing||Number(existing.owner_id)!==uid||Number(existing.is_active)!==1)return send(c,{error:'题库不存在或你没有管理权限'},404);
      if(version!==Number(existing.version)+1)return send(c,{error:'题库版本已变化，请刷新列表后重试'},409);
    }else{
      if(existing)return send(c,{error:'题库编号已存在，请重新创建'},409);
      if(version!==1)return send(c,{error:'新题库版本必须从 1 开始'},400);
      const ownedCount=await db.prepare('SELECT COUNT(*) AS cnt FROM PrivateBanks WHERE owner_id=? AND is_active=1').bind(uid).first();
      if(Number(ownedCount?.cnt||0)>=MAX_OWNED_BANKS_PER_USER)return send(c,{error:`每个账号最多可创建 ${MAX_OWNED_BANKS_PER_USER} 个私有题库`},409);
    }
    const privateKey=await getServerPrivateKey(c.env);
    const wrappingKey=await deriveWrappingKey(privateKey,cryptoData.publicKey,cryptoData.salt,uploadInfo(bankId,version));
    const rawContentKey=await crypto.subtle.decrypt(
      {name:'AES-GCM',iv:cryptoData.wrapIv,additionalData:uploadKeyAad(bankId,version)},
      wrappingKey,
      cryptoData.wrappedKey
    );
    const validContentKey=rawContentKey.byteLength===32;
    new Uint8Array(rawContentKey).fill(0);
    if(!validContentKey)return send(c,{error:'题库内容密钥无效'},400);
    const values=[
      metadata.name,metadata.shortName,metadata.category,metadata.description,metadata.icon,
      metadata.questionCount,Number(metadata.hasAiExplanation),version,cryptoData.ciphertext,cryptoData.payloadIv,cryptoData.wrappedKey,
      cryptoData.publicKey,cryptoData.salt,cryptoData.wrapIv,cryptoData.payloadBytes
    ];
    if(updating){
      // The encrypted payload is not inspected by the server. The owner-side
      // preview sends only IDs whose matched question and answer stayed the same.
      // Keep receipts for those stable IDs; changed/removed questions lose stale stats.
      const results=await db.batch([
        db.prepare(
          'UPDATE PrivateBanks SET name=?,short_name=?,category=?,description=?,icon=?,question_count=?,has_ai_explanation=?,version=?,payload_ciphertext=?,payload_iv=?,wrapped_content_key=?,upload_public_key=?,upload_salt=?,upload_wrap_iv=?,payload_bytes=?,updated_at=CURRENT_TIMESTAMP '+
          'WHERE bank_id=? AND owner_id=? AND version=? AND is_active=1'
        ).bind(...values,bankId,uid,version-1),
        db.prepare(
          'DELETE FROM PrivateBankAttemptReceipts WHERE bank_id=? '+
          'AND question_id NOT IN (SELECT value FROM json_each(?)) '+
          'AND EXISTS(SELECT 1 FROM PrivateBanks WHERE bank_id=? AND version=?)'
        ).bind(bankId,JSON.stringify(preserveQuestionIds),bankId,version)
      ]);
      if(Number(results?.[0]?.meta?.changes)!==1)return send(c,{error:'题库已被其他操作更新，请刷新后重试'},409);
    }else{
      await db.prepare(
        'INSERT INTO PrivateBanks(bank_id,owner_id,name,short_name,category,description,icon,question_count,has_ai_explanation,version,payload_ciphertext,payload_iv,wrapped_content_key,upload_public_key,upload_salt,upload_wrap_iv,payload_bytes,is_active) '+
        'VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)'
      ).bind(bankId,uid,...values).run();
    }
    const row=await db.prepare(
        'SELECT b.bank_id,b.owner_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at,'+
        '(SELECT count(*) FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.revoked_at IS NULL) AS grant_count,'+
        "(SELECT count(*) FROM PrivateBankCorrections c WHERE c.bank_id=b.bank_id AND c.status='open') AS open_correction_count "+
        'FROM PrivateBanks b WHERE b.bank_id=?'
    ).bind(bankId).first();
    return send(c,{success:true,bank:bankMeta(row,uid)},updating?200:201);
  }catch(error){
    console.error('[private bank save]',error);
    if(String(error.message||'').includes('私有题库加密密钥未配置'))return send(c,{error:error.message},503);
    if(String(error.name||'').includes('OperationError'))return send(c,{error:'题库密钥封装验证失败，请重新选择文件并上传'},400);
    return send(c,{error:'私有题库保存失败，请稍后重试'},503);
  }
}

// Trial data is derived only from the authenticated owner's stored full payload.
const trialInfo=bankId=>encoder.encode('qbank-private-bank:trial:v1:'+bankId);
const trialAad=bankId=>encoder.encode('qbank-private-bank:trial-payload:v1:'+bankId);
const listingMeta=row=>({listed:row.listed===1,trialEnabled:row.trial_enabled===1,trialCount:Number(row.trial_count)||0,contact:row.contact||'',creatorLabel:row.creator_label||''});
// Use chapter-balanced sampling without replacement; randomize only once.
function sampleTrialQuestions(questions){
  const randomPool=new Uint32Array(1024);let randomIndex=randomPool.length;
  const randomWord=()=>{if(randomIndex===randomPool.length){crypto.getRandomValues(randomPool);randomIndex=0;}return randomPool[randomIndex++];};
  const shuffle=items=>{
    for(let i=items.length-1;i>0;i--){
      const bound=i+1,limit=0x100000000-(0x100000000%bound);
      let value;do{value=randomWord();}while(value>=limit);
      const j=value%bound;[items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  };
  if(questions.length<=30)return [...questions];
  const groups=new Map();
  for(const [index,q] of questions.entries()){
    const id=Number(q?.lectureId);
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(index);
  }
  const buckets=shuffle([...groups.values()].map(shuffle)),chosen=[];
  while(chosen.length<30){
    for(const bucket of buckets){
      if(bucket.length)chosen.push(bucket.pop());
      if(chosen.length===30)break;
    }
  }
  return chosen.sort((a,b)=>a-b).map(index=>questions[index]);
}
async function buildTrialSnapshot(env,row){
  const privateKey=await getServerPrivateKey(env),bankId=row.bank_id,version=Number(row.version);
  const uploadKey=await deriveWrappingKey(privateKey,asBytes(row.upload_public_key),asBytes(row.upload_salt),uploadInfo(bankId,version));
  const rawKey=await crypto.subtle.decrypt({name:'AES-GCM',iv:asBytes(row.upload_wrap_iv),additionalData:uploadKeyAad(bankId,version)},uploadKey,asBytes(row.wrapped_content_key));
  let bytes,trialBytes;
  try{
    const key=await crypto.subtle.importKey('raw',rawKey,'AES-GCM',false,['decrypt']);
    bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:asBytes(row.payload_iv),additionalData:encoder.encode('qbank-private-bank:payload:v1:'+bankId+':'+version)},key,asBytes(row.payload_ciphertext)));
    const payload=JSON.parse(new TextDecoder().decode(bytes));
    if(payload.schemaVersion!==1||!Array.isArray(payload.questions)||payload.questions.length!==Number(row.question_count)||!Array.isArray(payload.lectures))throw new Error('Invalid private bank payload');
    const questions=sampleTrialQuestions(payload.questions);
    const ids=new Set();
    for(const q of questions){if(!privateBankQuestionBelongs(privateBankSubjectId(bankId),q?.id)||ids.has(q.id))throw new Error('Invalid trial question ID');ids.add(q.id);}
    const chapterIds=new Set(questions.map(q=>Number(q.lectureId)));
    const lectures=payload.lectures.filter(ch=>chapterIds.has(Number(ch.id))).map(ch=>({id:ch.id,name:ch.name}));
    if(!questions.length||lectures.length!==chapterIds.size)throw new Error('Invalid trial chapters');
    trialBytes=encoder.encode(JSON.stringify({schemaVersion:1,lectures,questions}));
    const publicKey=asBytes(row.upload_public_key),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const trialKey=await deriveWrappingKey(privateKey,publicKey,salt,trialInfo(bankId));
    const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:trialAad(bankId)},trialKey,trialBytes));
    return {count:questions.length,ciphertext,iv,publicKey,salt};
  }finally{new Uint8Array(rawKey).fill(0);bytes?.fill(0);trialBytes?.fill(0);}
}
function registerPrivateBankListingRoutes(app){
  app.get('/api/private-banks/catalog',async c=>{
    const limited=await checkRateLimit(c,'public-catalog');if(limited)return limited;
    try{
      const result=await c.env.DB.prepare('SELECT b.bank_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at,l.listed,l.trial_enabled,l.trial_count,l.contact,l.creator_label FROM PrivateBankListings l JOIN PrivateBanks b ON b.bank_id=l.bank_id WHERE l.listed=1 AND b.is_active=1 ORDER BY b.updated_at DESC LIMIT 200').all();
      return sendPublic(c,{success:true,banks:(result.results||[]).map(r=>({...bankMeta(r,undefined),owner:false,role:'locked',...listingMeta(r)}))});
    }catch{return send(c,{error:'公开私有题库暂不可用'},503);}
  });
  app.get('/api/private-banks/:bankId/listing',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'listing');if(limited)return limited;
    try{
      if(!await getOwnedBank(c.env.DB,uid,bankId))return send(c,{error:'题库不存在或无管理权限'},404);
      const row=await c.env.DB.prepare('SELECT listed,trial_enabled,trial_count,contact,creator_label FROM PrivateBankListings WHERE bank_id=?').bind(bankId).first();
      return send(c,{success:true,listing:listingMeta(row||{})});
    }catch{return send(c,{error:'展示设置暂不可用'},503);}
  });
  app.put('/api/private-banks/:bankId/listing',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'listing-write');if(limited)return limited;
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式错误'},400);}
    if(typeof body?.listed!=='boolean'||typeof body?.trialEnabled!=='boolean'||typeof body?.description!=='string'||typeof body?.contact!=='string'||typeof body?.creatorLabel!=='string'||body.description.length>300||body.contact.length>300||body.creatorLabel.length>60||body.trialEnabled&&!body.listed)return send(c,{error:'展示设置格式错误'},400);
    try{
      const db=c.env.DB,owned=await getOwnedBank(db,uid,bankId);
      if(!owned)return send(c,{error:'题库不存在或无管理权限'},404);
      const existing=await db.prepare('SELECT trial_count FROM PrivateBankListings WHERE bank_id=?').bind(bankId).first();
      let snapshot=null;
      if(body.trialEnabled&&!Number(existing?.trial_count)){
        const row=await getAccessibleBank(db,uid,bankId);
        if(!row||Number(row.version)!==Number(owned.version))return send(c,{error:'题库已更新，请重试'},409);
        snapshot=await buildTrialSnapshot(c.env,row);
      }
      const result=await db.batch([
        db.prepare('INSERT INTO PrivateBankListings(bank_id,listed,trial_enabled,contact,creator_label,trial_count,trial_ciphertext,trial_iv,trial_public_key,trial_salt) SELECT ?,?,?,?, ?,COALESCE((SELECT NULLIF(trial_count,0) FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_ciphertext FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_iv FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_public_key FROM PrivateBankListings WHERE bank_id=?),?),COALESCE((SELECT trial_salt FROM PrivateBankListings WHERE bank_id=?),?) WHERE EXISTS(SELECT 1 FROM PrivateBanks WHERE bank_id=? AND owner_id=? AND version=? AND is_active=1) ON CONFLICT(bank_id) DO UPDATE SET listed=excluded.listed,trial_enabled=excluded.trial_enabled,contact=excluded.contact,creator_label=excluded.creator_label,trial_count=CASE WHEN PrivateBankListings.trial_count>0 THEN PrivateBankListings.trial_count ELSE excluded.trial_count END,trial_ciphertext=COALESCE(PrivateBankListings.trial_ciphertext,excluded.trial_ciphertext),trial_iv=COALESCE(PrivateBankListings.trial_iv,excluded.trial_iv),trial_public_key=COALESCE(PrivateBankListings.trial_public_key,excluded.trial_public_key),trial_salt=COALESCE(PrivateBankListings.trial_salt,excluded.trial_salt)').bind(bankId,Number(body.listed),Number(body.trialEnabled),body.contact.trim(),body.creatorLabel.trim(),bankId,snapshot?.count||0,bankId,snapshot?.ciphertext||null,bankId,snapshot?.iv||null,bankId,snapshot?.publicKey||null,bankId,snapshot?.salt||null,bankId,uid,owned.version),
        db.prepare('UPDATE PrivateBanks SET description=? WHERE bank_id=? AND owner_id=? AND version=? AND is_active=1').bind(body.description.trim(),bankId,uid,owned.version)
      ]);
      if(Number(result[0]?.meta?.changes)!==1||Number(result[1]?.meta?.changes)!==1)return send(c,{error:'题库已更新，请重试'},409);
      const row=await db.prepare('SELECT listed,trial_enabled,trial_count,contact,creator_label FROM PrivateBankListings WHERE bank_id=?').bind(bankId).first();
      return send(c,{success:true,listing:listingMeta(row),description:body.description.trim()});
    }catch(error){console.error('[private bank listing save]',error?.name);return send(c,{error:'展示设置保存失败，请稍后重试'},503);}
  });
  app.get('/api/private-banks/:bankId/trial',async c=>{
    const bankId=c.req.param('bankId');
    if(!BANK_ID.test(bankId||''))return send(c,{error:'试用不可用'},404);
    const limited=await checkRateLimit(c,'public-trial');if(limited)return limited;
    let bytes;
    try{
      const row=await c.env.DB.prepare('SELECT l.trial_count,l.trial_ciphertext,l.trial_iv,l.trial_public_key,l.trial_salt FROM PrivateBankListings l JOIN PrivateBanks b ON b.bank_id=l.bank_id WHERE l.bank_id=? AND l.listed=1 AND l.trial_enabled=1 AND b.is_active=1').bind(bankId).first();
      if(!row)return send(c,{error:'该题库未开放试用'},404);
      const key=await deriveWrappingKey(await getServerPrivateKey(c.env),asBytes(row.trial_public_key),asBytes(row.trial_salt),trialInfo(bankId));
      bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:asBytes(row.trial_iv),additionalData:trialAad(bankId)},key,asBytes(row.trial_ciphertext)));
      const payload=JSON.parse(new TextDecoder().decode(bytes));
      if(!Array.isArray(payload.questions)||payload.questions.length!==Number(row.trial_count)||payload.questions.length>30)throw new Error('Invalid trial snapshot');
      return send(c,{success:true,payload});
    }catch(error){console.error('[private bank trial]',error?.name);return send(c,{error:'试用暂不可用'},503);}
    finally{bytes?.fill(0);}
  });
}

const correctionInfo=(bankId,id)=>encoder.encode('qbank-private-bank:correction:v1:'+bankId+':'+id);
const correctionAad=(bankId,id,questionId)=>encoder.encode('qbank-private-bank:correction-payload:v1:'+bankId+':'+id+':'+questionId);
const VALID_CORRECTION_STATUSES=new Set(['open','resolved','dismissed']);
async function encryptPrivateCorrection(env,bankId,id,questionId,payloadObj){
  const privateKey=await getServerPrivateKey(env);
  const ephemeral=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const publicKey=new Uint8Array(await crypto.subtle.exportKey('raw',ephemeral.publicKey));
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const bytes=encoder.encode(JSON.stringify(payloadObj));
  try{
    const key=await deriveWrappingKey(privateKey,publicKey,salt,correctionInfo(bankId,id));
    const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:correctionAad(bankId,id,questionId)},key,bytes));
    return {ciphertext,iv,publicKey,salt};
  }finally{bytes.fill(0);}
}
async function decryptPrivateCorrection(env,row){
  const privateKey=await getServerPrivateKey(env);
  const key=await deriveWrappingKey(privateKey,asBytes(row.payload_public_key),asBytes(row.payload_salt),correctionInfo(row.bank_id,row.id));
  let bytes;
  try{
    bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:asBytes(row.payload_iv),additionalData:correctionAad(row.bank_id,row.id,row.question_id)},key,asBytes(row.payload_ciphertext)));
    return JSON.parse(new TextDecoder().decode(bytes));
  }finally{bytes?.fill(0);}
}
function validatePrivateCorrectionBody(bankId,body){
  const questionId=typeof body?.questionId==='string'?body.questionId.trim():'';
  if(!privateBankQuestionBelongs(privateBankSubjectId(bankId),questionId))return null;
  const stem=typeof body?.stem==='string'?body.stem.trim():'';
  if(!stem||stem.length>8000)return null;
  const originalRaw=body?.original===undefined?'暂无解析':body.original;
  if(typeof originalRaw!=='string')return null;
  const original=(originalRaw.trim()||'暂无解析');
  if(original.length>5000)return null;
  const correction=validateTypedCorrection(body?.correction,stem,original);
  if(!correction)return null;
  const reason=typeof body?.reason==='string'?body.reason.trim():'';
  if(!reason||reason.length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/u.test(reason))return null;
  return {questionId,stem,original,correction,reason,anonymous:Boolean(body?.anonymous)};
}
function registerPrivateBankCorrectionRoutes(app){
  app.get('/api/private-banks/corrections/mine',async c=>{
    const uid=c.get('user')?.id;
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'correction-read');if(limited)return limited;
    try{
      const result=await c.env.DB.prepare(
        'SELECT c.id,c.bank_id,c.question_id,c.kind,c.status,c.bank_version,c.payload_ciphertext,c.payload_iv,c.payload_public_key,c.payload_salt,c.created_at,c.updated_at,'+
        'b.name AS bank_name,b.owner_id,b.is_active,g.user_id AS granted_user_id '+
        'FROM PrivateBankCorrections c '+
        'JOIN PrivateBanks b ON b.bank_id=c.bank_id '+
        'LEFT JOIN PrivateBankGrants g ON g.bank_id=c.bank_id AND g.user_id=c.user_id AND g.revoked_at IS NULL '+
        'WHERE c.user_id=? ORDER BY c.created_at DESC LIMIT 50'
      ).bind(uid).all();
      const items=[];
      for(const row of result.results||[]){
        const hasAccess=Number(row.is_active)===1&&(Number(row.owner_id)===uid||row.granted_user_id!=null);
        let stem='',reason='',anonymous=false;
        if(hasAccess){
          try{
            const payload=await decryptPrivateCorrection(c.env,row);
            stem=typeof payload?.stem==='string'?payload.stem:'';
            reason=typeof payload?.reason==='string'?payload.reason:'';
            anonymous=Boolean(payload?.anonymous);
          }catch(error){console.error('[private bank correction mine decrypt]',error?.name||'Error');}
        }
        items.push({
          id:row.id,
          bankId:row.bank_id,
          bankName:row.bank_name,
          questionId:row.question_id,
          kind:row.kind,
          status:row.status,
          bankVersion:Number(row.bank_version)||1,
          createdAt:row.created_at,
          updatedAt:row.updated_at,
          ...(hasAccess?{stem,reason,anonymous}:{})
        });
      }
      return send(c,{success:true,items});
    }catch(error){
      console.error('[private bank correction mine]',error?.name||'Error');
      return send(c,{error:'私有题库勘误记录暂时不可用'},503);
    }
  });

  app.post('/api/private-banks/:bankId/corrections',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'correction-write');if(limited)return limited;
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或无权访问'},404);
    let body;
    try{body=await readBoundedJson(c,MAX_CORRECTION_BODY_BYTES);}
    catch(err){return send(c,{error:err?.status===413?'勘误内容过大':'请求格式无效'},err?.status===413?413:400);}
    const validated=validatePrivateCorrectionBody(bankId,body);
    if(!validated)return send(c,{error:'请填写有效的勘误内容和理由；不得包含链接或异常字符'},400);
    const serializedPayload={
      stem:validated.stem,
      original:validated.original,
      correction:validated.correction,
      reason:validated.reason,
      anonymous:validated.anonymous
    };
    if(encoder.encode(JSON.stringify(serializedPayload)).length>MAX_CORRECTION_PAYLOAD_BYTES){
      return send(c,{error:'勘误内容超过大小上限，请精简后重试'},413);
    }
    try{
      const db=c.env.DB;
      const bank=await getAccessibleBankVersion(db,uid,bankId);
      if(!bank)return send(c,{error:'题库不存在或无权访问'},404);
      const id=crypto.randomUUID();
      const version=Number(bank.version)||1;
      const encrypted=await encryptPrivateCorrection(c.env,bankId,id,validated.questionId,serializedPayload);
      const result=await db.prepare(
        "INSERT OR IGNORE INTO PrivateBankCorrections(id,bank_id,user_id,question_id,kind,status,bank_version,payload_ciphertext,payload_iv,payload_public_key,payload_salt) "+
        "SELECT ?,?,?,?,?,'open',?,?,?,?,? WHERE (SELECT COUNT(*) FROM PrivateBankCorrections WHERE user_id=? AND created_at>datetime('now','-1 day'))<20 "+
        "AND EXISTS(SELECT 1 FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL)))"
      ).bind(id,bankId,uid,validated.questionId,validated.correction.kind,version,encrypted.ciphertext,encrypted.iv,encrypted.publicKey,encrypted.salt,uid,bankId,uid,uid).run();
      if(Number(result.meta?.changes)!==1)return send(c,{error:'同一题已有待处理勘误、无访问权限或今日私有题库勘误提交已达上限（20条）'},409);
      return send(c,{success:true,id,status:'open',bankVersion:version},201);
    }catch(error){
      console.error('[private bank correction create]',error?.name||'Error');
      if(String(error.message||'').includes('私有题库加密密钥未配置'))return send(c,{error:error.message},503);
      return send(c,{error:'私有题库勘误提交失败，请稍后重试'},503);
    }
  });

  app.get('/api/private-banks/:bankId/corrections',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'correction-read');if(limited)return limited;
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或你没有管理权限'},404);
    try{
      const db=c.env.DB;
      if(!await getOwnedBank(db,uid,bankId))return send(c,{error:'题库不存在或你没有管理权限'},404);
      const rawLimit=Number.parseInt(c.req.query('limit')||'30',10);
      const limit=Number.isFinite(rawLimit)?Math.min(50,Math.max(1,rawLimit)):30;
      const rawOffset=Number.parseInt(c.req.query('offset')||'0',10);
      const offset=Number.isFinite(rawOffset)?Math.max(0,rawOffset):0;
      const result=await db.prepare(
        'SELECT c.id,c.bank_id,c.question_id,c.kind,c.status,c.bank_version,c.payload_ciphertext,c.payload_iv,c.payload_public_key,c.payload_salt,c.created_at,c.updated_at,u.username '+
        "FROM PrivateBankCorrections c JOIN Users u ON u.id=c.user_id WHERE c.bank_id=? AND c.status<>'cancelled' "+
        "ORDER BY CASE WHEN c.status='open' THEN 0 ELSE 1 END,c.created_at DESC LIMIT ? OFFSET ?"
      ).bind(bankId,limit,offset).all();
      const items=[];
      for(const row of result.results||[]){
        try{
          const payload=await decryptPrivateCorrection(c.env,row);
          const anonymous=Boolean(payload?.anonymous);
          items.push({
            id:row.id,
            bankId:row.bank_id,
            questionId:row.question_id,
            kind:row.kind,
            status:row.status,
            bankVersion:Number(row.bank_version)||1,
            createdAt:row.created_at,
            updatedAt:row.updated_at,
            anonymous,
            submitter:anonymous?'匿名用户':(row.username||'已授权用户'),
            stem:typeof payload?.stem==='string'?payload.stem:'',
            original:typeof payload?.original==='string'?payload.original:'暂无解析',
            correction:payload?.correction||null,
            reason:typeof payload?.reason==='string'?payload.reason:'',
            decryptError:false
          });
        }catch(error){
          console.error('[private bank correction decrypt]',error?.name||'Error');
          items.push({
            id:row.id,
            bankId:row.bank_id,
            questionId:row.question_id,
            kind:row.kind,
            status:row.status,
            bankVersion:Number(row.bank_version)||1,
            createdAt:row.created_at,
            updatedAt:row.updated_at,
            anonymous:false,
            submitter:'已授权用户',
            stem:'',
            original:'暂无解析',
            correction:null,
            reason:'',
            decryptError:true
          });
        }
      }
      return send(c,{success:true,items});
    }catch(error){
      console.error('[private bank correction list]',error?.name||'Error');
      if(String(error.message||'').includes('私有题库加密密钥未配置'))return send(c,{error:error.message},503);
      return send(c,{error:'私有题库勘误列表暂时不可用'},503);
    }
  });

  app.post('/api/private-banks/:bankId/corrections/:correctionId/status',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId'),correctionId=c.req.param('correctionId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'correction-write');if(limited)return limited;
    if(!BANK_ID.test(bankId||'')||!CORRECTION_ID.test(correctionId||''))return send(c,{error:'勘误记录不存在'},404);
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    const status=body?.status;
    if(!VALID_CORRECTION_STATUSES.has(status))return send(c,{error:'无效的勘误状态'},400);
    try{
      const db=c.env.DB;
      if(!await getOwnedBank(db,uid,bankId))return send(c,{error:'题库不存在或你没有管理权限'},404);
      const result=await db.prepare(
        "UPDATE PrivateBankCorrections SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND bank_id=? AND status<>'cancelled'"
      ).bind(status,correctionId,bankId).run();
      if(Number(result.meta?.changes)!==1)return send(c,{error:'勘误记录不存在或已撤回'},404);
      return send(c,{success:true,id:correctionId,status});
    }catch(error){
      if(/UNIQUE constraint/i.test(String(error?.message||''))){
        return send(c,{error:'该题已有待处理勘误，无法重复打开'},409);
      }
      console.error('[private bank correction status]',error?.name||'Error');
      return send(c,{error:'更新勘误状态失败，请稍后重试'},503);
    }
  });

  app.post('/api/private-banks/:bankId/corrections/:correctionId/cancel',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId'),correctionId=c.req.param('correctionId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'correction-write');if(limited)return limited;
    if(!BANK_ID.test(bankId||'')||!CORRECTION_ID.test(correctionId||''))return send(c,{error:'勘误记录不存在'},404);
    try{
      const result=await c.env.DB.prepare(
        "UPDATE PrivateBankCorrections SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND bank_id=? AND user_id=? AND status='open'"
      ).bind(correctionId,bankId,uid).run();
      if(Number(result.meta?.changes)!==1)return send(c,{error:'勘误记录不存在或已处理，无法撤回'},404);
      return send(c,{success:true,id:correctionId,status:'cancelled'});
    }catch(error){
      console.error('[private bank correction cancel]',error?.name||'Error');
      return send(c,{error:'撤回勘误失败，请稍后重试'},503);
    }
  });
}

export function registerPrivateBankRoutes(app){
  registerPrivateBankListingRoutes(app);
  registerPrivateBankCorrectionRoutes(app);
  app.get('/api/private-banks',async c=>{
    const uid=c.get('user')?.id;
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'list');
    if(limited)return limited;
    try{
      const result=await c.env.DB.prepare(
        'SELECT b.bank_id,b.owner_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at,'+
        '(SELECT count(*) FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.revoked_at IS NULL) AS grant_count,'+
        "(SELECT count(*) FROM PrivateBankCorrections c WHERE c.bank_id=b.bank_id AND c.status='open') AS open_correction_count "+
        'FROM PrivateBanks b WHERE b.is_active=1 AND (b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL)) '+
        'ORDER BY b.updated_at DESC LIMIT 200'
      ).bind(uid,uid).all();
      return send(c,{success:true,banks:(result.results||[]).map(row=>bankMeta(row,uid))});
    }catch(error){
      console.error('[private bank list]',error);
      return send(c,{error:'私有题库列表暂时不可用'},503);
    }
  });

  app.post('/api/private-banks',async c=>{
    let body;
    try{body=await readBoundedJson(c,MAX_UPLOAD_BODY_BYTES);}
    catch(err){return send(c,{error:err?.status===413?'题库请求体过大':'请求格式无效'},err?.status===413?413:400);}
    return saveBank(c,body?.bankId,false,body);
  });

  app.put('/api/private-banks/:bankId',c=>saveBank(c,c.req.param('bankId'),true));

  app.post('/api/private-banks/redeem',async c=>{
    const uid=c.get('user')?.id;
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'redeem');
    if(limited)return limited;
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    const outcome=(status,reason,body,type)=>{
      // Never log the raw invite, hash, user ID or bank content.
      console.info('[private bank redeem outcome]',JSON.stringify({status,reason,...(type?{type}:{})}));
      return send(c,body,status);
    };
    const code=normalizeCode(body?.code);
    if(!INVITE_CODE.test(code))return outcome(400,'invalid_format',{error:'邀请码格式不正确，请完整复制 QB- 开头的兑换码',code:'INVITE_FORMAT_INVALID'});
    try{
      const db=c.env.DB,codeHash=await hashPrivateInviteCode(code);
      const invite=await db.prepare(
        'SELECT i.invite_id,i.bank_id,i.revoked_at,i.expires_at,i.max_uses,i.used_count,i.invite_type,'+
        'b.owner_id,b.name,b.short_name,b.category,b.description,b.icon,b.question_count,b.has_ai_explanation,b.version,b.updated_at '+
        'FROM PrivateInviteCodes i JOIN PrivateBanks b ON b.bank_id=i.bank_id WHERE i.code_hash=? AND b.is_active=1'
      ).bind(codeHash).first();
      if(!invite)return outcome(404,'not_found',{error:'邀请码不存在或对应题库已关闭',code:'INVITE_NOT_FOUND'});
      if(body?.expectedBankId&&invite.bank_id!==body.expectedBankId)return outcome(404,'wrong_bank',{error:'邀请码不属于当前题库',code:'INVITE_WRONG_BANK'},invite.invite_type);
      if(invite.revoked_at)return outcome(404,'revoked',{error:'邀请码已撤销，请联系创建者获取新码',code:'INVITE_REVOKED'},invite.invite_type);
      if(invite.expires_at&&invite.expires_at<=new Date().toISOString())return outcome(404,'expired',{error:'邀请码已过期，请联系创建者获取新码',code:'INVITE_EXPIRED'},invite.invite_type);
      if(Number(invite.owner_id)===uid||await getActiveGrant(db,uid,invite.bank_id)){
        return outcome(200,'already_unlocked',{success:true,alreadyUnlocked:true,bank:bankMeta(invite,uid)},invite.invite_type);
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
        if(await getActiveGrant(db,uid,invite.bank_id))return outcome(200,'already_unlocked',{success:true,alreadyUnlocked:true,bank:bankMeta(invite,uid)},invite.invite_type);
        return outcome(409,'unavailable_or_exhausted',{error:'邀请码已失效、过期或兑换次数已用完',code:'INVITE_UNAVAILABLE'},invite.invite_type);
      }
      // Guard against a reported successful UPDATE without an effective grant.
      if(!await getActiveGrant(db,uid,invite.bank_id))return outcome(503,'grant_missing',{error:'兑换未完成授权，请联系维护者',code:'INVITE_GRANT_MISSING'},invite.invite_type);
      return outcome(200,'redeemed',{success:true,alreadyUnlocked:false,bank:bankMeta(invite,uid)},invite.invite_type);
    }catch(error){
      console.error('[private bank redeem]',error);
      return send(c,{error:'邀请码兑换暂时失败，请稍后重试'},503);
    }
  });

  app.post('/api/private-banks/:bankId/invites',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'invite');
    if(limited)return limited;
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在'},404);
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    const type=body?.type;
    if(!['dynamic','static'].includes(type))return send(c,{error:'邀请码类型不正确'},400);
    let expiresAt,maxUses;
    try{expiresAt=normalizeExpiry(body.expiresAt);maxUses=normalizeMaxUses(body.maxUses,type);}
    catch(error){return send(c,{error:error.message},400);}
    try{
      const bank=await getOwnedBank(c.env.DB,uid,bankId);
      if(!bank)return send(c,{error:'题库不存在或你没有管理权限'},404);
      const inviteCount=await c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM PrivateInviteCodes WHERE bank_id=?').bind(bankId).first();
      if(Number(inviteCount?.cnt||0)>=MAX_INVITES_PER_BANK)return send(c,{error:`单个题库最多保留 ${MAX_INVITES_PER_BANK} 条邀请码记录`},409);
      const code=inviteCode(),inviteId=crypto.randomUUID(),codeHash=await hashPrivateInviteCode(code);
      const statements=[];
      if(type==='dynamic')statements.push(c.env.DB.prepare(
        "UPDATE PrivateInviteCodes SET revoked_at=CURRENT_TIMESTAMP WHERE bank_id=? AND invite_type='dynamic' AND revoked_at IS NULL"
      ).bind(bankId));
      statements.push(c.env.DB.prepare(
        'INSERT INTO PrivateInviteCodes(invite_id,bank_id,code_hash,invite_type,max_uses,used_count,expires_at,revoked_at) VALUES(?,?,?,?,?,0,?,NULL)'
      ).bind(inviteId,bankId,codeHash,type,maxUses,expiresAt));
      await c.env.DB.batch(statements);
      return send(c,{success:true,code,invite:{id:inviteId,type,maxUses,usedCount:0,expiresAt,createdAt:new Date().toISOString()}},201);
    }catch(error){
      console.error('[private bank invite create]',error);
      return send(c,{error:'邀请码创建失败，请稍后重试'},503);
    }
  });

  app.get('/api/private-banks/:bankId/invites',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'manage-invites');
    if(limited)return limited;
    try{
      if(!await getOwnedBank(c.env.DB,uid,bankId))return send(c,{error:'题库不存在或你没有管理权限'},404);
      const result=await c.env.DB.prepare(
        'SELECT invite_id AS id,invite_type AS type,max_uses AS maxUses,used_count AS usedCount,expires_at AS expiresAt,revoked_at AS revokedAt,created_at AS createdAt '+
        'FROM PrivateInviteCodes WHERE bank_id=? ORDER BY created_at DESC LIMIT 200'
      ).bind(bankId).all();
      return send(c,{success:true,invites:result.results||[]});
    }catch(error){return send(c,{error:'邀请码列表暂时不可用'},503);}
  });

  app.post('/api/private-banks/:bankId/invites/:inviteId/revoke',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId'),inviteId=c.req.param('inviteId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'invite');
    if(limited)return limited;
    try{
      if(!await getOwnedBank(c.env.DB,uid,bankId))return send(c,{error:'题库不存在或你没有管理权限'},404);
      const result=await c.env.DB.prepare(
        'UPDATE PrivateInviteCodes SET revoked_at=COALESCE(revoked_at,CURRENT_TIMESTAMP) WHERE invite_id=? AND bank_id=?'
      ).bind(inviteId,bankId).run();
      if(Number(result.meta?.changes)!==1)return send(c,{error:'邀请码不存在'},404);
      return send(c,{success:true});
    }catch(error){return send(c,{error:'邀请码撤销失败，请稍后重试'},503);}
  });

  app.get('/api/private-banks/:bankId/grants',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'manage-grants');
    if(limited)return limited;
    try{
      if(!await getOwnedBank(c.env.DB,uid,bankId))return send(c,{error:'题库不存在或你没有管理权限'},404);
      const result=await c.env.DB.prepare(
        'SELECT g.user_id AS userId,u.username AS username,g.granted_at AS grantedAt '+
        'FROM PrivateBankGrants g JOIN Users u ON u.id=g.user_id WHERE g.bank_id=? AND g.revoked_at IS NULL ORDER BY g.granted_at DESC LIMIT 200'
      ).bind(bankId).all();
      return send(c,{success:true,grants:result.results||[]});
    }catch(error){return send(c,{error:'授权用户列表暂时不可用'},503);}
  });

  app.delete('/api/private-banks/:bankId/grants/:userId',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId'),target=Number(c.req.param('userId'));
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'manage');
    if(limited)return limited;
    if(!Number.isSafeInteger(target)||target<=0)return send(c,{error:'用户编号不正确'},400);
    try{
      if(!await getOwnedBank(c.env.DB,uid,bankId))return send(c,{error:'题库不存在或你没有管理权限'},404);
      const result=await c.env.DB.prepare(
        'UPDATE PrivateBankGrants SET revoked_at=COALESCE(revoked_at,CURRENT_TIMESTAMP) WHERE bank_id=? AND user_id=? AND revoked_at IS NULL'
      ).bind(bankId,target).run();
      if(Number(result.meta?.changes)!==1)return send(c,{error:'该用户没有有效授权'},404);
      return send(c,{success:true});
    }catch(error){return send(c,{error:'撤销用户授权失败，请稍后重试'},503);}
  });

  app.delete('/api/private-banks/:bankId',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'manage');
    if(limited)return limited;
    try{
      if(!await getOwnedBank(c.env.DB,uid,bankId))return send(c,{error:'题库不存在或你没有管理权限'},404);
      // The database deletion trigger atomically clears learning events and progress.
      const result=await c.env.DB.prepare('DELETE FROM PrivateBanks WHERE bank_id=? AND owner_id=?').bind(bankId,uid).run();
      if(Number(result.meta?.changes)!==1)return send(c,{error:'题库不存在或你没有管理权限'},404);
      return send(c,{success:true});
    }catch(error){return send(c,{error:'题库删除失败，请稍后重试'},503);}
  });

  app.post('/api/private-banks/:bankId/attempts',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'stats');
    if(limited)return limited;
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或无权访问'},404);
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    if(!Array.isArray(body?.results))return send(c,{error:'答题统计格式不正确'},400);
    try{
      const db=c.env.DB;
      const bank=await getAccessibleBankVersion(db,uid,bankId);
      if(!bank)return send(c,{error:'题库不存在或无权访问'},404);
      const privacy=c.get('privacy')||{};
      const enabled=privacy.shareStats===true&&typeof privacy.statsEpoch==='string'&&privacy.statsEpoch.length>0;
      const userHash=enabled?await hashText('qbank-private-bank-stats:v1:'+bankId+':'+uid+':'+String(c.env.JWT_SECRET||'')):null;
      const ack=[],rows=[],seen=new Set();
      const prefix='PRV-'+bankId+'-Q';
      for(const item of body.results.slice(0,100)){
        if(!item||typeof item.attemptId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.attemptId)||typeof item.questionId!=='string'||item.questionId.length>160||typeof item.isCorrect!=='boolean')continue;
        if(seen.has(item.attemptId))continue;
        seen.add(item.attemptId);
        if(!item.questionId.startsWith(prefix))continue;
        const numPart=item.questionId.slice(prefix.length);
        if(!/^[1-9][0-9]*$/.test(numPart))continue;
        // IDs are stable opaque identifiers; their numeric suffix is not a
        // question ordinal and must not be compared with question_count.
        ack.push(item.attemptId);
        if(enabled&&item.statsEpoch===privacy.statsEpoch&&Number.isSafeInteger(Number(item.version))&&Number(item.version)===Number(bank.version)){
          const answerKey=normalizePrivateAnswerKey(item.answerKey,item.isCorrect);
          rows.push([bankId,item.attemptId,item.questionId,userHash,item.isCorrect?1:0,answerKey]);
        }
      }
      const statements=[];
      for(let i=0;i<rows.length;i+=15){
        const chunk=rows.slice(i,i+15);
        statements.push(db.prepare(
          'INSERT INTO PrivateBankAttemptReceipts(bank_id,attempt_id,question_id,user_hash,is_correct,answer_key) VALUES '+chunk.map(()=>'(?,?,?,?,?,?)').join(',')+
          ' ON CONFLICT(bank_id,attempt_id) DO NOTHING'
        ).bind(...chunk.flat()));
      }
      if(statements.length)await db.batch(statements);
      return send(c,{success:true,statsAck:ack});
    }catch(error){
      console.error('[private bank stats]',error?.message||error);
      return send(c,{error:'私有题库统计暂不可用'},503);
    }
  });

  app.get('/api/private-banks/:bankId/ranking',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'read');
    if(limited)return limited;
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或无权访问'},404);
    try{
      const db=c.env.DB;
      if(!await hasAccessibleBank(db,uid,bankId))return send(c,{error:'题库不存在或无权访问'},404);
      const rawLimit=Number.parseInt(c.req.query('limit')||'20',10);
      const limit=Number.isFinite(rawLimit)?Math.min(100,Math.max(1,rawLimit)):20;
      const result=await db.prepare(
        'SELECT question_id,COUNT(*) AS total_attempts,SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END) AS error_count,COUNT(DISTINCT user_hash) AS user_count '+
        'FROM PrivateBankAttemptReceipts WHERE bank_id=? GROUP BY question_id '+
        'HAVING SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END)>0 '+
        'ORDER BY SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END) DESC,(1.0*SUM(CASE WHEN is_correct=0 THEN 1 ELSE 0 END)/NULLIF(COUNT(*),0)) DESC,COUNT(*) DESC LIMIT ?'
      ).bind(bankId,limit).all();
      const rows=result.results||[];
      const optionStatsByQuestion=new Map();
      const questionIds=rows.map(item=>item.question_id).filter(Boolean);
      for(let i=0;i<questionIds.length;i+=80){
        const chunk=questionIds.slice(i,i+80);
        const statResult=await db.prepare(
          'SELECT question_id,answer_key,COUNT(*) AS cnt FROM PrivateBankAttemptReceipts '+
          'WHERE bank_id=? AND is_correct=0 AND answer_key IS NOT NULL AND answer_key<>\'\' '+
          'AND question_id IN ('+chunk.map(()=>'?').join(',')+') GROUP BY question_id,answer_key'
        ).bind(bankId,...chunk).all();
        for(const statRow of (statResult.results||[])){
          const key=statRow.answer_key;
          const cnt=Number(statRow.cnt)||0;
          if(typeof key!=='string'||!/^[A-Z]{1,26}$/.test(key)||cnt<=0)continue;
          let map=optionStatsByQuestion.get(statRow.question_id);
          if(!map){map={};optionStatsByQuestion.set(statRow.question_id,map);}
          for(const ch of new Set(key))map[ch]=(map[ch]||0)+cnt;
        }
      }
      return send(c,{success:true,ranking:rows.map((item,index)=>({
        rank:index+1,
        questionId:item.question_id,
        errorCount:Number(item.error_count)||0,
        totalAttempts:Number(item.total_attempts)||0,
        errorRate:item.total_attempts>0?Math.round((item.error_count/item.total_attempts)*100):0,
        userCount:Number(item.user_count)||0,
        optionStats:optionStatsByQuestion.get(item.question_id)||{}
      }))});
    }catch(error){
      console.error('[private bank ranking]',error?.message||error);
      return send(c,{error:'私有题库易错榜暂不可用'},503);
    }
  });

  app.post('/api/private-banks/:bankId/offline-lease',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'read');
    if(limited)return limited;
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或无权访问'},404);
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    if(typeof body?.deviceId!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(body.deviceId))return send(c,{error:'设备离线标识不正确'},400);
    let clientPublicKey;
    try{clientPublicKey=fromBase64Url(body?.clientPublicKey);}
    catch(error){return send(c,{error:error.message},400);}
    if(clientPublicKey.length!==65)return send(c,{error:'设备公钥长度不正确'},400);
    const actualDeviceId=await deviceIdForPublicKey(clientPublicKey);
    if(actualDeviceId!==body.deviceId)return send(c,{error:'设备离线标识与设备公钥不匹配'},400);
    try{
      try{await crypto.subtle.importKey('raw',clientPublicKey,{name:'ECDH',namedCurve:'P-256'},false,[]);}
      catch{return send(c,{error:'设备公钥无效'},400);}
      const row=await getAccessibleBankVersion(c.env.DB,uid,bankId);
      if(!row)return send(c,{error:'题库不存在或无权访问'},404);
      const version=Number(row.version)||1;
      const privateKey=await getServerPrivateKey(c.env);
      const offlineLease=await issueOfflineLease(c.env,privateKey,{bankId,userId:uid,version,deviceId:actualDeviceId});
      return send(c,{success:true,bankId,version,offlineLease});
    }catch(error){
      console.error('[private bank offline lease refresh]',error?.name||'Error',error?.message||String(error));
      if(String(error.message||'').includes('私有题库加密密钥未配置'))return send(c,{error:error.message},503);
      return send(c,{error:'离线授权续期失败，请稍后重试'},503);
    }
  });

  app.post('/api/private-banks/:bankId/session',async c=>{
    const uid=c.get('user')?.id,bankId=c.req.param('bankId');
    if(!Number.isSafeInteger(uid)||uid<=0)return send(c,{error:'请先登录'},401);
    const limited=await checkRateLimit(c,'read');
    if(limited)return limited;
    if(!BANK_ID.test(bankId||''))return send(c,{error:'题库不存在或无权访问'},404);
    let body;
    try{body=await c.req.json();}catch{return send(c,{error:'请求格式无效'},400);}
    const sessionId=body?.sessionId;
    if(typeof sessionId!=='string'||!SESSION_ID.test(sessionId))return send(c,{error:'一次性会话编号不正确'},400);
    let clientPublicKey;
    try{clientPublicKey=fromBase64Url(body?.clientPublicKey);}
    catch(error){return send(c,{error:error.message},400);}
    let deviceId=null;
    if(body?.deviceId!==undefined){
      if(typeof body.deviceId!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(body.deviceId))return send(c,{error:'设备离线标识不正确'},400);
      deviceId=await deviceIdForPublicKey(clientPublicKey);
      if(deviceId!==body.deviceId)return send(c,{error:'设备离线标识与读取公钥不匹配'},400);
    }
    let stage='load-authorized-bank';
    try{
      const db=c.env.DB;
      const row=await getAccessibleBank(db,uid,bankId);
      if(!row)return send(c,{error:'题库不存在或无权访问'},404);
      stage='load-server-private-key';
      const privateKey=await getServerPrivateKey(c.env);
      stage='import-client-public-key';
      let clientPublic;
      try{
        clientPublic=await crypto.subtle.importKey('raw',clientPublicKey,{name:'ECDH',namedCurve:'P-256'},false,[]);
      }catch(error){
        console.warn('[private bank session client key rejected]',error?.name||'Error',error?.message||String(error));
        return send(c,{error:'浏览器生成的本次读取公钥无效，请刷新页面后重试'},400);
      }
      const sessionHash=await hashText(sessionId);
      const expiresAt=new Date(Date.now()+2*60_000).toISOString();
      const version=Number(row.version)||1;
      stage='unwrap-upload-content-key';
      const uploadKey=await deriveWrappingKey(privateKey,asBytes(row.upload_public_key),asBytes(row.upload_salt),uploadInfo(bankId,version));
      const rawContentKey=await crypto.subtle.decrypt(
        {name:'AES-GCM',iv:asBytes(row.upload_wrap_iv),additionalData:uploadKeyAad(bankId,version)},
        uploadKey,
        asBytes(row.wrapped_content_key)
      );
      try{
        if(rawContentKey.byteLength!==32)return send(c,{error:'题库密钥数据损坏'},503);
        const salt=crypto.getRandomValues(new Uint8Array(16));
        const wrapIv=crypto.getRandomValues(new Uint8Array(12));
        stage='wrap-content-key-for-client-session';
        const sessionKey=await deriveWrappingKeyFromPublicKey(privateKey,clientPublic,salt,downloadInfo(bankId,version,sessionId,expiresAt));
        const wrappedKey=await crypto.subtle.encrypt(
          {name:'AES-GCM',iv:wrapIv,additionalData:downloadKeyAad(bankId,version,sessionId,expiresAt)},
          sessionKey,
          rawContentKey
        );
        stage='persist-one-time-session';
        const inserted=await db.prepare(
          'INSERT INTO PrivateBankSessions(session_id_hash,user_id,bank_id,expires_at) '+
          'SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM PrivateBanks b WHERE b.bank_id=? AND b.is_active=1 AND '+
          '(b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL))) '+
          'ON CONFLICT(session_id_hash) DO NOTHING'
        ).bind(sessionHash,uid,bankId,expiresAt,bankId,uid,uid).run();
        if(Number(inserted.meta?.changes)!==1){
          if(!await hasAccessibleBank(db,uid,bankId))return send(c,{error:'题库不存在或无权访问'},404);
          return send(c,{error:'本次解密会话已经使用，请重新读取题库'},409);
        }
        let offlineLease=null;
        if(deviceId){
          try{offlineLease=await issueOfflineLease(c.env,privateKey,{bankId,userId:uid,version,deviceId});}
          catch(error){console.error('[private bank offline lease]',error?.name||'Error',error?.message||String(error));}
        }
        return send(c,{
          success:true,
          bank:bankMeta(row,uid),
          sessionId,
          version,
          wrapSalt:toBase64(salt),
          wrapIv:toBase64(wrapIv),
          wrappedKey:toBase64(new Uint8Array(wrappedKey)),
          payloadIv:toBase64(asBytes(row.payload_iv)),
          ciphertext:toBase64(asBytes(row.payload_ciphertext)),
          payloadBytes:Number(row.payload_bytes)||0,
          expiresAt,
          offlineLease
        });
      }finally{new Uint8Array(rawContentKey).fill(0);}
    }catch(error){
      console.error('[private bank encrypted read]',stage,error?.name||'Error',error?.message||String(error));
      if(String(error.message||'').includes('私有题库加密密钥未配置'))return send(c,{error:error.message},503);
      return send(c,{error:'私有题库加密读取失败，请稍后重试'},503);
    }
  });
}
