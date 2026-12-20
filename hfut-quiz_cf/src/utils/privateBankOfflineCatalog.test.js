import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePrivateBankMetadata,
  privateSubjectCacheKey,
  readPrivateSubjectCache,
  writePrivateSubjectCache,
  mergePrivateBankSubjects,
  reconcilePrivateBankSubjects
} from './privateBanks.js';
import {listPrivateBankOfflineMetadata} from './privateBankOfflineStorage.js';

const validDeviceId='a'.repeat(43);

function makeMemoryStorage(){
  const map=new Map();
  return {
    getItem:key=>(map.has(key)?map.get(key):null),
    setItem:(key,value)=>{map.set(key,String(value));},
    removeItem:key=>{map.delete(key);}
  };
}

function makeMockIndexedDB(records){
  let lastRange=null;
  let closed=false;
  const db={
    objectStoreNames:{contains:()=>true},
    transaction(){
      const tx={
        oncomplete:null,
        onabort:null,
        onerror:null,
        objectStore(){
          return {
            getAll(range){
              lastRange=range||null;
              const req={result:null,onsuccess:null,onerror:null};
              queueMicrotask(()=>{
                const filtered=range
                  ?records.filter(r=>r.key>=range.lower&&r.key<=range.upper)
                  :records;
                req.result=filtered;
                req.onsuccess?.();
                queueMicrotask(()=>tx.oncomplete?.());
              });
              return req;
            }
          };
        }
      };
      return tx;
    },
    close(){closed=true;}
  };
  return {
    indexedDB:{
      open(){
        const req={result:db,onsuccess:null,onerror:null,onupgradeneeded:null,onblocked:null};
        queueMicrotask(()=>req.onsuccess?.());
        return req;
      }
    },
    IDBKeyRange:{
      bound:(lower,upper)=>({lower,upper})
    },
    getLastRange:()=>lastRange,
    isClosed:()=>closed
  };
}

function makeDeviceRecord(userId,bankId,overrides={}){
  return {
    key:userId+':'+bankId,
    userId,
    bankId,
    privateKey:{type:'private',algorithm:{name:'ECDH',namedCurve:'P-256'}},
    publicKeyRaw:new Uint8Array(65),
    deviceId:validDeviceId,
    offlinePackage:{
      response:{
        version:2,
        ciphertext:'secret-ciphertext',
        wrappedKey:'secret-wrapped-key',
        bank:{
          id:'private-'+bankId,
          bankId,
          privateBank:true,
          name:'离线题库 '+bankId,
          questionCount:12,
          version:2,
          lectures:[{id:1,name:'第一章'}]
        }
      },
      lease:{token:'secret-lease-token'}
    },
    ...overrides
  };
}

test('normalizePrivateBankMetadata 允许空或缺失 lectures 且 JSON 往返幂等',()=>{
  const rawUndefined={bankId:'bank-alpha',name:'私有题库A',questionCount:10,version:1};
  const normUndefined=normalizePrivateBankMetadata(rawUndefined);
  assert.ok(normUndefined);
  assert.deepEqual(normUndefined.lectures,[]);

  const roundtripped=normalizePrivateBankMetadata(JSON.parse(JSON.stringify(normUndefined)));
  assert.ok(roundtripped);
  assert.equal(roundtripped.bankId,'bank-alpha');
  assert.deepEqual(roundtripped.lectures,[]);

  const normNull=normalizePrivateBankMetadata({...rawUndefined,lectures:null});
  assert.ok(normNull);
  assert.deepEqual(normNull.lectures,[]);

  const normEmpty=normalizePrivateBankMetadata({...rawUndefined,lectures:[]});
  assert.ok(normEmpty);
  assert.deepEqual(normEmpty.lectures,[]);

  assert.equal(normalizePrivateBankMetadata({...rawUndefined,lectures:'bad'}),null);
  assert.equal(normalizePrivateBankMetadata({...rawUndefined,lectures:{}}),null);
  assert.equal(normalizePrivateBankMetadata({...rawUndefined,lectures:[{id:0,name:'无效'},{id:1,name:''}]}),null);
  assert.equal(normalizePrivateBankMetadata({...rawUndefined,lectures:[{id:1,name:'一'},{id:1,name:'二'}]}),null);
  assert.equal(normalizePrivateBankMetadata({...rawUndefined,lectures:[{id:-1,name:'负'}]}),null);
});

test('readPrivateSubjectCache 与 writePrivateSubjectCache 往返保留无章节私有题库',()=>{
  const storage=makeMemoryStorage();
  const normalized=normalizePrivateBankMetadata({
    bankId:'bank-cache',
    name:'缓存测试题库',
    questionCount:50,
    version:3
  });
  writePrivateSubjectCache(42,[normalized],storage);
  assert.ok(storage.getItem(privateSubjectCacheKey(42)));

  const loaded=readPrivateSubjectCache(42,storage);
  assert.equal(loaded.length,1);
  assert.equal(loaded[0].bankId,'bank-cache');
  assert.equal(loaded[0].version,3);
  assert.deepEqual(loaded[0].lectures,[]);

  assert.deepEqual(readPrivateSubjectCache(0,storage),[]);
  assert.deepEqual(readPrivateSubjectCache('bad',storage),[]);
  storage.setItem(privateSubjectCacheKey(99),'{invalid-json');
  assert.deepEqual(readPrivateSubjectCache(99,storage),[]);
});

test('mergePrivateBankSubjects 与 reconcilePrivateBankSubjects 正确保留同版本章节并找出失效离线副本',()=>{
  const serverEmpty=[
    {bankId:'bank-a',name:'题库A',version:2,questionCount:20},
    {bankId:'bank-b',name:'题库B新',version:3,questionCount:30}
  ];
  const local=[
    {bankId:'bank-a',name:'题库A旧',version:2,questionCount:20,lectures:[{id:1,name:'导论'},{id:2,name:'核心'}]},
    {bankId:'bank-b',name:'题库B旧',version:2,questionCount:25,lectures:[{id:1,name:'旧章'}]},
    {bankId:'bank-c',name:'已撤销题库',version:1,questionCount:10,lectures:[{id:1,name:'章1'}]},
    {bankId:'bank-c',name:'已撤销题库重复',version:1,questionCount:10}
  ];

  const merged=mergePrivateBankSubjects(serverEmpty,local);
  assert.deepEqual(merged.map(item=>item.bankId),['bank-a','bank-b','bank-c']);
  assert.deepEqual(merged[0].lectures,[{id:1,name:'导论'},{id:2,name:'核心'}]);
  assert.equal(merged[0].name,'题库A');
  assert.deepEqual(merged[1].lectures,[]);
  assert.equal(merged[1].version,3);
  assert.equal(merged[2].bankId,'bank-c');

  const reconciled=reconcilePrivateBankSubjects(serverEmpty,local);
  assert.deepEqual(reconciled.banks.map(item=>item.bankId),['bank-a','bank-b']);
  assert.deepEqual(reconciled.banks[0].lectures,[{id:1,name:'导论'},{id:2,name:'核心'}]);
  assert.deepEqual(reconciled.banks[1].lectures,[]);
  assert.deepEqual(reconciled.staleBankIds.sort(),['bank-b','bank-c']);
});

test('listPrivateBankOfflineMetadata 按账号隔离且不泄露私钥、密文或授权凭证',async()=>{
  const origIDB=globalThis.indexedDB;
  const origRange=globalThis.IDBKeyRange;
  const records=[
    makeDeviceRecord(7,'bank-one'),
    makeDeviceRecord(7,'bank-no-pkg',{offlinePackage:null}),
    makeDeviceRecord(7,'bank-bad-device',{deviceId:'invalid'}),
    makeDeviceRecord(8,'bank-other-user')
  ];
  const mock=makeMockIndexedDB(records);
  globalThis.indexedDB=mock.indexedDB;
  globalThis.IDBKeyRange=mock.IDBKeyRange;
  try{
    assert.deepEqual(await listPrivateBankOfflineMetadata(0),[]);
    assert.deepEqual(await listPrivateBankOfflineMetadata(null),[]);

    const list=await listPrivateBankOfflineMetadata(7);
    assert.deepEqual(mock.getLastRange(),{lower:'7:',upper:'7:\uffff'});
    assert.equal(mock.isClosed(),true);
    assert.equal(list.length,1);
    assert.equal(list[0].bankId,'bank-one');
    assert.equal(list[0].version,2);
    assert.equal(list[0].name,'离线题库 bank-one');
    assert.equal(Object.hasOwn(list[0],'privateKey'),false);
    assert.equal(Object.hasOwn(list[0],'ciphertext'),false);
    assert.equal(Object.hasOwn(list[0],'wrappedKey'),false);
    assert.equal(Object.hasOwn(list[0],'offlineLease'),false);
    assert.equal(Object.hasOwn(list[0],'offlinePackage'),false);
  }finally{
    if(origIDB===undefined)delete globalThis.indexedDB;
    else globalThis.indexedDB=origIDB;
    if(origRange===undefined)delete globalThis.IDBKeyRange;
    else globalThis.IDBKeyRange=origRange;
  }
});
