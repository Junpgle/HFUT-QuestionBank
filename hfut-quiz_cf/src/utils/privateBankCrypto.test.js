import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
globalThis.crypto??=webcrypto;
import {encryptPrivateBankPayload,createPrivateBankReadSession,verifyPrivateBankOfflineLease} from './privateBankCrypto.js';

const enc=new TextEncoder();
const b64=bytes=>{
  let binary='';
  for(const byte of new Uint8Array(bytes))binary+=String.fromCharCode(byte);
  return btoa(binary);
};
const b64url=bytes=>b64(bytes).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fromB64=value=>Uint8Array.from(atob(value),char=>char.charCodeAt(0));
const fromB64url=value=>{
  const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(normalized+'='.repeat((4-normalized.length%4)%4)),char=>char.charCodeAt(0));
};
const uploadInfo=(id,version)=>enc.encode('qbank-private-bank:upload:v1:'+id+':'+version);
const uploadAad=(id,version)=>enc.encode('qbank-private-bank:upload-key:v1:'+id+':'+version);
const downloadInfo=(id,version,session,expiresAt)=>enc.encode('qbank-private-bank:download:v1:'+id+':'+version+':'+session+':'+expiresAt);
const downloadAad=(id,version,session,expiresAt)=>enc.encode('qbank-private-bank:download-key:v1:'+id+':'+version+':'+session+':'+expiresAt);
async function derive(privateKey,publicBytes,salt,info){
  const remote=await crypto.subtle.importKey('raw',publicBytes,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const bits=await crypto.subtle.deriveBits({name:'ECDH',public:remote},privateKey,256);
  const material=await crypto.subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt,info},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function createServerResponse(upload,serverPrivate,session,bankId,version){
  const uploadPublic=await crypto.subtle.importKey('raw',fromB64url(upload.clientPublicKey),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const uploadBits=await crypto.subtle.deriveBits({name:'ECDH',public:uploadPublic},serverPrivate,256);
  const uploadMaterial=await crypto.subtle.importKey('raw',uploadBits,'HKDF',false,['deriveKey']);
  const uploadWrap=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:fromB64(upload.salt),info:uploadInfo(bankId,version)},uploadMaterial,{name:'AES-GCM',length:256},false,['decrypt']);
  const rawKey=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(upload.wrapIv),additionalData:uploadAad(bankId,version)},uploadWrap,fromB64(upload.wrappedKey));
  const salt=crypto.getRandomValues(new Uint8Array(16)),wrapIv=crypto.getRandomValues(new Uint8Array(12));
  const expiresAt=new Date(Date.now()+2*60_000).toISOString();
  const wrapKey=await derive(serverPrivate,fromB64url(session.clientPublicKey),salt,downloadInfo(bankId,version,session.sessionId,expiresAt));
  const wrappedKey=await crypto.subtle.encrypt({name:'AES-GCM',iv:wrapIv,additionalData:downloadAad(bankId,version,session.sessionId,expiresAt)},wrapKey,rawKey);
  return {
    sessionId:session.sessionId,version,expiresAt,
    wrapSalt:b64(salt),wrapIv:b64(wrapIv),wrappedKey:b64(wrappedKey),
    payloadIv:upload.payloadIv,ciphertext:upload.ciphertext,payloadBytes:upload.payloadBytes
  };
}

test('upload encrypts the full JSON and a one-time read session decrypts it once',async()=>{
  const server=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const publicJwk=await crypto.subtle.exportKey('jwk',server.publicKey);
  const bankId='test-bank',version=1;
  const payload={schemaVersion:1,lectures:[{id:1,name:'第一章'}],questions:[{id:'PRV-test-bank-Q1',question:'私密题干-不可被抓包读取',answer:'A'}]};
  const upload=await encryptPrivateBankPayload(payload,bankId,version,publicJwk);
  assert.equal(upload.encryptionVersion,1);
  assert.equal(upload.payloadBytes,enc.encode(JSON.stringify(payload)).length);
  assert.equal(upload.ciphertext.includes('私密题干'),false);
  assert.equal(fromB64(upload.ciphertext).length,upload.payloadBytes+16);
  const session=await createPrivateBankReadSession(bankId,publicJwk);
  const response=await createServerResponse(upload,server.privateKey,session,bankId,version);
  assert.deepEqual(await session.decrypt(response),payload);
  await assert.rejects(()=>session.decrypt(response),/已使用/);
});

test('wrong session ID and altered ciphertext cannot decrypt a private bank',async()=>{
  const server=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const publicJwk=await crypto.subtle.exportKey('jwk',server.publicKey);
  const bankId='secure-bank',version=2;
  const payload={schemaVersion:1,lectures:[{id:1,name:'第一章'}],questions:[{id:'PRV-secure-bank-Q1',question:'仅授权用户可见'}]};
  const upload=await encryptPrivateBankPayload(payload,bankId,version,publicJwk);
  const session=await createPrivateBankReadSession(bankId,publicJwk);
  const response=await createServerResponse(upload,server.privateKey,session,bankId,version);
  await assert.rejects(()=>session.decrypt({...response,sessionId:'wrong-session-id'}));
  const second=await createPrivateBankReadSession(bankId,publicJwk);
  const secondResponse=await createServerResponse(upload,server.privateKey,second,bankId,version);
  const corrupted={...secondResponse,ciphertext:b64(Uint8Array.from([...fromB64(secondResponse.ciphertext).slice(0,-1),fromB64(secondResponse.ciphertext).at(-1)^1]))};
  await assert.rejects(()=>second.decrypt(corrupted));
  const third=await createPrivateBankReadSession(bankId,publicJwk);
  const thirdResponse=await createServerResponse(upload,server.privateKey,third,bankId,version);
  const expired={...thirdResponse,expiresAt:new Date(Date.now()-1000).toISOString()};
  await assert.rejects(()=>third.decrypt(expired),/过期/);
  const fourth=await createPrivateBankReadSession(bankId,publicJwk);
  const fourthResponse=await createServerResponse(upload,server.privateKey,fourth,bankId,version);
  const alteredExpiry={...fourthResponse,expiresAt:new Date(Date.now()+3*60_000).toISOString()};
  await assert.rejects(()=>fourth.decrypt(alteredExpiry));
});

test('pinned offline signing key rejects forged self-signed lease with swapped publicKey',async()=>{
  const serverSigner=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const attackerSigner=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const serverPub=await crypto.subtle.exportKey('jwk',serverSigner.publicKey);
  const attackerPub=await crypto.subtle.exportKey('jwk',attackerSigner.publicKey);
  const now=Date.now();
  const makeLease=async(signer,pub,keyId='pinned-v1')=>{
    const payload={iss:'qbank-private-bank',v:1,bankId:'alpha',userId:1,version:1,deviceId:'D'.repeat(43),issuedAt:now-1000,expiresAt:now-1000+54*60*60*1000};
    const encoded=b64url(enc.encode(JSON.stringify(payload)));
    const sig=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signer.privateKey,enc.encode(encoded)));
    return {token:encoded+'.'+b64url(sig),publicKey:pub,keyId};
  };
  const validLease=await makeLease(serverSigner,serverPub);
  const forgedLease=await makeLease(attackerSigner,attackerPub);
  const opts={bankId:'alpha',userId:1,version:1,deviceId:'D'.repeat(43),now,pinnedPublicKey:serverPub};
  await verifyPrivateBankOfflineLease(validLease,opts);
  await assert.rejects(()=>verifyPrivateBankOfflineLease(forgedLease,opts),/签名验证失败/);
  await assert.rejects(()=>verifyPrivateBankOfflineLease(validLease,{...opts,pinnedPublicKey:null}),/客户端版本过旧/);
});
