// 私有题库应用层加密：题库正文只在当前页面内存中短暂解密。
const SERVER_PUBLIC_KEY = Object.freeze({
  kty:'EC',
  crv:'P-256',
  x:'nKEmHB9MvlACopHdVx-dbjZnprXmYZpBpJYF6-lRiIU',
  y:'eb7a4326BmL_m29v22lHFHpDNOQNYGgW6jB6Doq9H4s',
  ext:true
});
// 运行 node hfut-backend/scripts/generate-private-bank-key.mjs --offline-signing 后自动写入并钉扎。
const PINNED_OFFLINE_SIGNING_PUBLIC_KEY = null;
const encoder=new TextEncoder();
const MAX_PLAINTEXT_BYTES=1_750_000;
const randomBytes=length=>crypto.getRandomValues(new Uint8Array(length));
const toBase64=bytes=>{
  let binary='';
  for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(binary);
};
const fromBase64=value=>{
  if(typeof value!=='string'||value.length>3_000_000)throw new Error('加密数据格式不正确');
  const binary=atob(value);
  return Uint8Array.from(binary,char=>char.charCodeAt(0));
};
const toBase64Url=bytes=>toBase64(bytes).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const bytesEqualLength=(value,length,label)=>{
  const bytes=fromBase64(value);
  if(bytes.length!==length)throw new Error(label+'长度不正确');
  return bytes;
};
const uploadInfo=(bankId,version)=>encoder.encode('qbank-private-bank:upload:v1:'+bankId+':'+version);
const uploadKeyAad=(bankId,version)=>encoder.encode('qbank-private-bank:upload-key:v1:'+bankId+':'+version);
const payloadAad=(bankId,version)=>encoder.encode('qbank-private-bank:payload:v1:'+bankId+':'+version);
const downloadInfo=(bankId,version,sessionId,expiresAt)=>encoder.encode('qbank-private-bank:download:v1:'+bankId+':'+version+':'+sessionId+':'+expiresAt);
const downloadKeyAad=(bankId,version,sessionId,expiresAt)=>encoder.encode('qbank-private-bank:download-key:v1:'+bankId+':'+version+':'+sessionId+':'+expiresAt);
async function importServerPublicKey(jwk=SERVER_PUBLIC_KEY){
  return crypto.subtle.importKey('jwk',jwk,{name:'ECDH',namedCurve:'P-256'},false,[]);
}
async function deriveWrappingKey(privateKey,publicKey,salt,info){
  const shared=await crypto.subtle.deriveBits({name:'ECDH',public:publicKey},privateKey,256);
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
function assertBankId(bankId){
  if(typeof bankId!=='string'||!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(bankId))throw new Error('题库编号不合法');
}
function assertVersion(version){
  if(!Number.isSafeInteger(Number(version))||Number(version)<1)throw new Error('题库版本不合法');
}
export async function encryptPrivateBankPayload(payload,bankId,version,serverPublicJwk=SERVER_PUBLIC_KEY){
  assertBankId(bankId);assertVersion(version);
  const plain=encoder.encode(JSON.stringify(payload));
  const payloadBytes=plain.length;
  if(!payloadBytes||payloadBytes>MAX_PLAINTEXT_BYTES)throw new Error('题库正文超过 1,750,000 字节安全上限');
  const contentKeyBytes=randomBytes(32);
  try{
    const contentKey=await crypto.subtle.importKey('raw',contentKeyBytes,'AES-GCM',false,['encrypt']);
    const payloadIv=randomBytes(12);
    const payloadCiphertext=await crypto.subtle.encrypt(
      {name:'AES-GCM',iv:payloadIv,additionalData:payloadAad(bankId,Number(version))},
      contentKey,
      plain
    );
    const ephemeral=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
    const serverPublic=await importServerPublicKey(serverPublicJwk);
    const salt=randomBytes(16);
    const wrappingKey=await deriveWrappingKey(ephemeral.privateKey,serverPublic,salt,uploadInfo(bankId,Number(version)));
    const wrapIv=randomBytes(12);
    const wrappedKey=await crypto.subtle.encrypt(
      {name:'AES-GCM',iv:wrapIv,additionalData:uploadKeyAad(bankId,Number(version))},
      wrappingKey,
      contentKeyBytes
    );
    const publicRaw=await crypto.subtle.exportKey('raw',ephemeral.publicKey);
    return {
      encryptionVersion:1,
      clientPublicKey:toBase64Url(new Uint8Array(publicRaw)),
      salt:toBase64(salt),
      wrapIv:toBase64(wrapIv),
      wrappedKey:toBase64(new Uint8Array(wrappedKey)),
      payloadIv:toBase64(payloadIv),
      ciphertext:toBase64(new Uint8Array(payloadCiphertext)),
      payloadBytes
    };
  }finally{
    contentKeyBytes.fill(0);
    plain.fill(0);
  }
}
export async function decryptPrivateBankResponse(bankId,response,privateKey,{allowExpiredSession=false,serverPublicJwk=SERVER_PUBLIC_KEY}={}){
  assertBankId(bankId);
  if(!privateKey)throw new Error('本机私有题库设备密钥不存在');
  const sessionId=String(response?.sessionId||'');
  if(!/^[A-Za-z0-9_-]{32}$/.test(sessionId))throw new Error('解密会话不匹配');
  const version=Number(response.version);assertVersion(version);
  const expiresAt=Date.parse(response.expiresAt);
  if(!Number.isFinite(expiresAt)||(!allowExpiredSession&&expiresAt<=Date.now()))throw new Error('本次解密会话已过期，请重新读取题库');
  const serverPublic=await importServerPublicKey(serverPublicJwk);
  const salt=bytesEqualLength(response.wrapSalt,16,'会话盐');
  const wrapIv=bytesEqualLength(response.wrapIv,12,'密钥封装向量');
  const payloadIv=bytesEqualLength(response.payloadIv,12,'题库加密向量');
  const wrappedKey=fromBase64(response.wrappedKey);
  const ciphertext=fromBase64(response.ciphertext);
  const payloadBytes=Number(response.payloadBytes);
  if(!Number.isSafeInteger(payloadBytes)||payloadBytes<1||payloadBytes>MAX_PLAINTEXT_BYTES||ciphertext.length!==payloadBytes+16)throw new Error('加密题库长度校验失败');
  if(wrappedKey.length!==48)throw new Error('内容密钥封装长度不正确');
  const wrappingKey=await deriveWrappingKey(privateKey,serverPublic,salt,downloadInfo(bankId,version,sessionId,response.expiresAt));
  const rawContentKey=await crypto.subtle.decrypt(
    {name:'AES-GCM',iv:wrapIv,additionalData:downloadKeyAad(bankId,version,sessionId,response.expiresAt)},
    wrappingKey,
    wrappedKey
  );
  try{
    const contentKey=await crypto.subtle.importKey('raw',rawContentKey,'AES-GCM',false,['decrypt']);
    const plaintext=await crypto.subtle.decrypt(
      {name:'AES-GCM',iv:payloadIv,additionalData:payloadAad(bankId,version)},
      contentKey,
      ciphertext
    );
    const bytes=new Uint8Array(plaintext);
    try{
      if(bytes.length!==payloadBytes)throw new Error('解密后的题库长度与服务端记录不一致');
      return JSON.parse(new TextDecoder().decode(bytes));
    }finally{bytes.fill(0);}
  }finally{new Uint8Array(rawContentKey).fill(0);}
}

export async function createPrivateBankReadSession(bankId,serverPublicJwk=SERVER_PUBLIC_KEY,deviceKeyPair=null){
  assertBankId(bankId);
  const pair=deviceKeyPair?.privateKey&&deviceKeyPair?.publicKeyRaw
    ?deviceKeyPair
    :await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
  const publicRaw=deviceKeyPair?.publicKeyRaw
    ?new Uint8Array(deviceKeyPair.publicKeyRaw)
    :new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
  const clientPublicKey=toBase64Url(publicRaw);
  const sessionId=toBase64Url(randomBytes(24));
  let privateKey=pair.privateKey;
  let used=false;
  return {
    sessionId,
    clientPublicKey,
    deviceId:deviceKeyPair?.deviceId||null,
    async decrypt(response){
      if(used||!privateKey)throw new Error('本次解密会话已使用，请重新读取题库');
      used=true;
      try{
        if(response?.sessionId!==sessionId)throw new Error('解密会话不匹配');
        return await decryptPrivateBankResponse(bankId,response,privateKey,{serverPublicJwk});
      }finally{privateKey=null;}
    }
  };
}

const fromBase64UrlToken=value=>{
  if(typeof value!=='string'||!value||value.length>4096||!/^[A-Za-z0-9_-]+$/.test(value))throw new Error('离线授权凭证格式不正确');
  const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
  const binary=atob(normalized+'='.repeat((4-normalized.length%4)%4));
  return Uint8Array.from(binary,char=>char.charCodeAt(0));
};

export async function verifyPrivateBankOfflineLease(offlineLease,{bankId,userId,deviceId,version,now=Date.now(),lastSeenAt=0,pinnedPublicKey=PINNED_OFFLINE_SIGNING_PUBLIC_KEY}={}){
  const token=String(offlineLease?.token||'');
  const parts=token.split('.');
  if(parts.length!==2)throw new Error('离线授权凭证格式不正确');
  if(!pinnedPublicKey&&offlineLease?.keyId==='pinned-v1')throw new Error('当前客户端版本过旧，请刷新页面后再使用离线授权');
  const publicJwk=pinnedPublicKey||offlineLease?.publicKey;
  if(publicJwk?.kty!=='EC'||publicJwk?.crv!=='P-256'||typeof publicJwk.x!=='string'||typeof publicJwk.y!=='string'||publicJwk.d)throw new Error('离线授权签名公钥无效');
  const key=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:publicJwk.x,y:publicJwk.y,ext:true},{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  let payload;
  try{payload=JSON.parse(new TextDecoder().decode(fromBase64UrlToken(parts[0])));}
  catch{throw new Error('离线授权凭证内容无效');}
  const signature=fromBase64UrlToken(parts[1]);
  if(signature.length!==64)throw new Error('离线授权签名长度不正确');
  const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,encoder.encode(parts[0]));
  if(!valid)throw new Error('离线授权签名验证失败');
  if(payload?.iss!=='qbank-private-bank'||payload?.v!==1)throw new Error('离线授权版本不受支持');
  if(String(payload.bankId)!==String(bankId)||Number(payload.userId)!==Number(userId)||String(payload.deviceId)!==String(deviceId)||Number(payload.version)!==Number(version))throw new Error('离线授权与当前账号、设备或题库版本不匹配');
  const issuedAt=Number(payload.issuedAt),expiresAt=Number(payload.expiresAt);
  if(!Number.isSafeInteger(issuedAt)||!Number.isSafeInteger(expiresAt)||expiresAt-issuedAt!==54*60*60*1000)throw new Error('离线授权有效期不正确');
  if(issuedAt>now+5*60_000)throw new Error('设备时间早于服务器授权时间，请联网校准后重试');
  if(Number(lastSeenAt)>0&&now+2*60_000<Number(lastSeenAt))throw new Error('检测到设备系统时间回拨，请联网校准时间后重新授权');
  if(expiresAt<=now)throw new Error('离线授权已过期，请联网重新验证');
  return payload;
}

export const privateBankCryptoLimits=Object.freeze({maxPlaintextBytes:MAX_PLAINTEXT_BYTES,offlineLeaseMs:54*60*60*1000});
