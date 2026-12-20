const DATABASE_NAME='qbank-private-bank-offline-v1';
const DATABASE_VERSION=1;
const STORE_NAME='banks';
const CLOCK_ROLLBACK_TOLERANCE_MS=2*60_000;

function openDatabase(){
  if(typeof indexedDB==='undefined')return Promise.reject(new Error('当前浏览器不支持私有题库离线存储'));
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DATABASE_NAME,DATABASE_VERSION);
    request.onupgradeneeded=()=>{
      const db=request.result;
      if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME,{keyPath:'key'});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('无法打开私有题库离线存储'));
    request.onblocked=()=>reject(new Error('私有题库离线存储正在被其他页面升级，请关闭其他 Qbank 页面后重试'));
  });
}
function requestResult(request){
  return new Promise((resolve,reject)=>{
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('私有题库离线存储读写失败'));
  });
}
function transactionDone(transaction){
  return new Promise((resolve,reject)=>{
    transaction.oncomplete=()=>resolve();
    transaction.onabort=()=>reject(transaction.error||new Error('私有题库离线存储事务已中止'));
    transaction.onerror=()=>reject(transaction.error||new Error('私有题库离线存储事务失败'));
  });
}
function recordKey(userId,bankId){
  const uid=Number(userId);
  if(!Number.isSafeInteger(uid)||uid<=0)throw new Error('离线授权账号无效');
  if(typeof bankId!=='string'||!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(bankId))throw new Error('题库编号不合法');
  return uid+':'+bankId;
}
function toBase64Url(bytes){
  let binary='';
  for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function makeDeviceId(publicKeyRaw){
  const digest=await crypto.subtle.digest('SHA-256',publicKeyRaw);
  return toBase64Url(new Uint8Array(digest));
}
function validDeviceRecord(record,key){
  return Boolean(record&&record.key===key&&record.privateKey?.type==='private'&&record.privateKey?.algorithm?.name==='ECDH'&&record.privateKey?.algorithm?.namedCurve==='P-256'&&record.publicKeyRaw?.byteLength===65&&typeof record.deviceId==='string'&&/^[A-Za-z0-9_-]{43}$/.test(record.deviceId));
}
async function readRecord(key){
  const db=await openDatabase();
  try{
    const transaction=db.transaction(STORE_NAME,'readonly');
    const done=transactionDone(transaction);
    const record=await requestResult(transaction.objectStore(STORE_NAME).get(key));
    await done;
    return record||null;
  }finally{db.close();}
}

export async function getOrCreatePrivateBankDevice(userId,bankId){
  const key=recordKey(userId,bankId);
  const existing=await readRecord(key);
  if(validDeviceRecord(existing,key)){
    const expected=await makeDeviceId(new Uint8Array(existing.publicKeyRaw));
    if(expected===existing.deviceId)return existing;
  }

  const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
  const publicKeyRaw=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
  const candidate={
    key,
    userId:Number(userId),
    bankId,
    privateKey:pair.privateKey,
    publicKeyRaw,
    deviceId:await makeDeviceId(publicKeyRaw),
    offlinePackage:null,
    lastSeenAt:0,
    updatedAt:Date.now()
  };

  const db=await openDatabase();
  const transaction=db.transaction(STORE_NAME,'readwrite');
  const done=transactionDone(transaction);
  try{
    await requestResult(transaction.objectStore(STORE_NAME).add(candidate));
    await done;
    db.close();
    return candidate;
  }catch(error){
    try{await done;}catch{ /* ignore */ }
    db.close();
    // Another tab may have created the device key concurrently. Reuse the winner.
    const winner=await readRecord(key);
    if(validDeviceRecord(winner,key))return winner;
    throw error;
  }
}

export async function getPrivateBankDevice(userId,bankId){
  const key=recordKey(userId,bankId);
  const record=await readRecord(key);
  if(!validDeviceRecord(record,key))return null;
  const expected=await makeDeviceId(new Uint8Array(record.publicKeyRaw));
  return expected===record.deviceId?record:null;
}

export async function savePrivateBankOfflinePackage(device,response,lease){
  if(!validDeviceRecord(device,recordKey(device?.userId,device?.bankId)))throw new Error('本机离线密钥不存在');
  if(!response?.ciphertext||!response?.wrappedKey||!lease?.issuedAt)throw new Error('离线题库密文或授权信息不完整');
  const db=await openDatabase();
  const transaction=db.transaction(STORE_NAME,'readwrite');
  const done=transactionDone(transaction);
  try{
    const store=transaction.objectStore(STORE_NAME);
    const record=await requestResult(store.get(device.key));
    if(!validDeviceRecord(record,device.key)||record.deviceId!==device.deviceId)throw new Error('本机离线密钥已变化，请重新联网下载题库');
    record.offlinePackage={response,lease:response.offlineLease,leasePayload:lease};
    record.lastSeenAt=Math.max(Number(record.lastSeenAt)||0,Date.now());
    record.updatedAt=Date.now();
    store.put(record);
    await done;
  }catch(error){
    try{await done;}catch{ /* ignore */ }
    throw error;
  }finally{db.close();}
}

export async function getPrivateBankOfflineRecord(userId,bankId){
  const key=recordKey(userId,bankId);
  const record=await readRecord(key);
  if(!validDeviceRecord(record,key)||!record.offlinePackage)return null;
  return record;
}

export async function listPrivateBankOfflineMetadata(userId){
  const uid=Number(userId);
  if(!Number.isSafeInteger(uid)||uid<=0||typeof indexedDB==='undefined')return [];
  const db=await openDatabase();
  try{
    const transaction=db.transaction(STORE_NAME,'readonly');
    const done=transactionDone(transaction);
    const store=transaction.objectStore(STORE_NAME);
    const range=typeof IDBKeyRange!=='undefined'&&typeof IDBKeyRange.bound==='function'
      ?IDBKeyRange.bound(uid+':',uid+':\uffff')
      :null;
    const records=await requestResult(range?store.getAll(range):store.getAll());
    await done;
    if(!Array.isArray(records))return [];
    const results=[];
    for(const record of records){
      if(!record||Number(record.userId)!==uid||typeof record.bankId!=='string')continue;
      let expectedKey;
      try{expectedKey=recordKey(uid,record.bankId);}catch{continue;}
      if(!validDeviceRecord(record,expectedKey))continue;
      const bank=record.offlinePackage?.response?.bank;
      if(!bank||typeof bank!=='object')continue;
      results.push({
        ...bank,
        bankId:record.bankId,
        version:Number(record.offlinePackage.response.version)||Number(bank.version)||1
      });
    }
    return results;
  }finally{db.close();}
}

export async function markPrivateBankOfflineUse(userId,bankId,now=Date.now()){
  const key=recordKey(userId,bankId);
  const db=await openDatabase();
  const transaction=db.transaction(STORE_NAME,'readwrite');
  const done=transactionDone(transaction);
  try{
    const store=transaction.objectStore(STORE_NAME);
    const record=await requestResult(store.get(key));
    if(!validDeviceRecord(record,key)||!record.offlinePackage)throw new Error('本机没有可用的私有题库离线副本');
    const lastSeenAt=Number(record.lastSeenAt)||0;
    if(lastSeenAt&&now+CLOCK_ROLLBACK_TOLERANCE_MS<lastSeenAt)throw new Error('检测到设备系统时间回拨，请联网校准时间后重新授权');
    record.lastSeenAt=Math.max(lastSeenAt,now);
    record.updatedAt=now;
    store.put(record);
    await done;
    return record.lastSeenAt;
  }catch(error){
    try{await done;}catch{ /* ignore */ }
    throw error;
  }finally{db.close();}
}

export async function clearPrivateBankOfflineRecord(userId,bankId){
  const key=recordKey(userId,bankId);
  const db=await openDatabase();
  try{
    const transaction=db.transaction(STORE_NAME,'readwrite');
    const done=transactionDone(transaction);
    transaction.objectStore(STORE_NAME).delete(key);
    await done;
  }finally{db.close();}
}

export function clearAllPrivateBankOfflineData(){
  if(typeof indexedDB==='undefined')return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const request=indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess=()=>resolve();
    request.onerror=()=>reject(request.error||new Error('清理私有题库离线存储失败'));
    request.onblocked=()=>resolve();
  });
}

export const privateBankOfflineStorageLimits=Object.freeze({clockRollbackToleranceMs:CLOCK_ROLLBACK_TOLERANCE_MS});
