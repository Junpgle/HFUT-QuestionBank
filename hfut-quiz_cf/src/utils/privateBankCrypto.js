// 私有题库应用层加密：题库正文只在当前页面内存中短暂解密。
const SERVER_PUBLIC_KEY = Object.freeze({
  kty:'EC',
  crv:'P-256',
  x:'FNF2TaXAorcBI3WmKHD_aoiw3s-92g-F0nDf4AJl0jQ',
  y:'R7AuhuU3ly-jCsTnlnMy9HaPfsqGN0GAMz0sCkpg_5I',
  ext:true
});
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
const fromBase64Url=value=>{
  if(typeof value!=='string'||!/^[A-Za-z0-9_-]{80,100}$/.test(value))throw new Error('临时公钥格式不正确');
  const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
  return fromBase64(normalized+'='.repeat((4-normalized.length%4)%4));
};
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
export async function createPrivateBankReadSession(bankId,serverPublicJwk=SERVER_PUBLIC_KEY){
  assertBankId(bankId);
  const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
  const serverPublic=await importServerPublicKey(serverPublicJwk);
  const clientPublicKey=toBase64Url(new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey)));
  const sessionId=toBase64Url(randomBytes(24));
  let privateKey=pair.privateKey;
  let used=false;
  return {
    sessionId,
    clientPublicKey,
    async decrypt(response){
      if(used||!privateKey)throw new Error('本次解密会话已使用，请重新读取题库');
      used=true;
      try{
        if(response?.sessionId!==sessionId)throw new Error('解密会话不匹配');
        const version=Number(response.version);assertVersion(version);
        const expiresAt=Date.parse(response.expiresAt);
        if(!Number.isFinite(expiresAt)||expiresAt<=Date.now())throw new Error('本次解密会话已过期，请重新读取题库');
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
      }finally{
        privateKey=null;
      }
    }
  };
}
export const privateBankCryptoLimits=Object.freeze({maxPlaintextBytes:MAX_PLAINTEXT_BYTES});
