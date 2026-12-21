import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
globalThis.crypto??=webcrypto;
import {
  hashPrivateInviteCode,
  privateBankQuestionBelongs,
  registerPrivateBankRoutes
} from './private-banks.js';
import {normalizePrivateBankMetadata,parsePrivateBank} from '../../hfut-quiz_cf/src/utils/privateBanks.js';
import {
  encryptPrivateBankPayload,
  createPrivateBankReadSession,
  decryptPrivateBankResponse,
  verifyPrivateBankOfflineLease
} from '../../hfut-quiz_cf/src/utils/privateBankCrypto.js';

const migration=readFileSync(new URL('../migrations/0010_private_banks.sql',import.meta.url),'utf8');
const aiExplanationMigration=readFileSync(new URL('../migrations/0016_private_bank_ai_explanation.sql',import.meta.url),'utf8');
const privateStatsMigration=readFileSync(new URL('../migrations/0015_private_bank_error_ranking.sql',import.meta.url),'utf8');
const privateOptionStatsMigration=readFileSync(new URL('../migrations/0022_private_bank_option_stats.sql',import.meta.url),'utf8');
const preservePrivateStatsMigration=readFileSync(new URL('../migrations/0025_preserve_private_bank_attempts.sql',import.meta.url),'utf8');
const privateCorrectionsMigration=readFileSync(new URL('../migrations/0017_private_bank_corrections.sql',import.meta.url),'utf8');
async function fixture({crossRealmBlobs=false,d1ArrayBlobs=false,progressIndex=true}={}){
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  sqlite.exec("CREATE TABLE Users(id INTEGER PRIMARY KEY,username TEXT,email_verified INTEGER NOT NULL); INSERT INTO Users VALUES(1,'owner',1),(2,'alice',1),(3,'bob',1); CREATE TABLE AccountPrivacyWithdrawals(user_id INTEGER PRIMARY KEY,resumed_at TEXT); CREATE TABLE UserProgress(user_id INTEGER PRIMARY KEY,brushed_ids TEXT,wrong_ids TEXT,mastered_ids TEXT,memorized_ids TEXT,favorite_ids TEXT,history TEXT);");
  sqlite.exec(readFileSync(new URL('../migrations/0001_smart_learning.sql',import.meta.url),'utf8'));
  sqlite.exec(migration);
  sqlite.exec(aiExplanationMigration);
  sqlite.exec(readFileSync(new URL('../migrations/0011_private_bank_listings.sql',import.meta.url),'utf8'));
  sqlite.exec('CREATE TABLE UserPresence(user_id INTEGER PRIMARY KEY,last_seen TEXT);');
  sqlite.exec(readFileSync(new URL('../migrations/0003_site_metrics.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../migrations/0012_d1_read_optimization.sql',import.meta.url),'utf8'));
  if(progressIndex)sqlite.exec(readFileSync(new URL('../migrations/0014_private_bank_progress_index.sql',import.meta.url),'utf8'));
  sqlite.exec(privateStatsMigration);
  sqlite.exec(privateOptionStatsMigration);
  sqlite.exec(preservePrivateStatsMigration);
  sqlite.exec(privateCorrectionsMigration);
  const toCrossRealmArrayBuffer=bytes=>{
    const buffer=runInNewContext('new ArrayBuffer('+bytes.byteLength+')');
    new Uint8Array(buffer).set(bytes);
    return buffer;
  };
  const normalizeRow=row=>{
    if((!crossRealmBlobs&&!d1ArrayBlobs)||!row)return row;
    for(const key of ['payload_ciphertext','payload_iv','payload_public_key','payload_salt','wrapped_content_key','upload_public_key','upload_salt','upload_wrap_iv','trial_ciphertext','trial_iv','trial_public_key','trial_salt']){
      if(Buffer.isBuffer(row[key])||row[key] instanceof Uint8Array)row[key]=d1ArrayBlobs?Array.from(row[key]):toCrossRealmArrayBuffer(row[key]);
    }
    return row;
  };
  const db={
    prepare(sql){
      return {all:()=>({results:sqlite.prepare(sql).all().map(normalizeRow)}),bind(...args){
        return {
          first:()=>normalizeRow(sqlite.prepare(sql).get(...args)||null),
          all:()=>({results:sqlite.prepare(sql).all(...args).map(normalizeRow)}),
          run:()=>{
            const result=sqlite.prepare(sql).run(...args);
            return {meta:{changes:Number(result.changes)||0}};
          }
        };
      }};
    },
    async batch(statements){
      sqlite.exec('BEGIN IMMEDIATE');
      try{
        const result=statements.map(statement=>statement.run());
        sqlite.exec('COMMIT');
        return result;
      }catch(error){
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const server=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const publicJwk=await crypto.subtle.exportKey('jwk',server.publicKey);
  const privatePkcs8=await crypto.subtle.exportKey('pkcs8',server.privateKey);
  const secretText=Buffer.from(privatePkcs8).toString('base64');
  const offlineSigningStore=new Map();
  const offlineKv={
    async get(key,type){
      const value=offlineSigningStore.get(key);
      if(value==null)return null;
      return type==='json'?JSON.parse(value):value;
    },
    async put(key,value){offlineSigningStore.set(key,String(value));}
  };
  const handlers=new Map();
  registerPrivateBankRoutes({
    get:(path,handler)=>handlers.set('GET '+path,handler),
    post:(path,handler)=>handlers.set('POST '+path,handler),
    put:(path,handler)=>handlers.set('PUT '+path,handler),
    delete:(path,handler)=>handlers.set('DELETE '+path,handler)
  });
  const call=(method,path,uid,{body=null,params={},query={},secretKeyBinding=false,privacy={shareStats:true,statsEpoch:'epoch-1'}}={})=>{
    const headers={};
    return handlers.get(method+' '+path)({
      env:{
        DB:db,
        JWT_SECRET:'test-private-stats-secret',
        QBANK_PRIVATE_BANK_ECDH_PRIVATE_KEY:secretKeyBinding?server.privateKey:secretText,
        RESOURCE_GUARD:offlineKv,
        QBANK_PRIVATE_BANK_WRITE_LIMIT:{limit:async()=>({success:true})}
      },
      get:key=>key==='privacy'?privacy:{id:uid},
      req:{
        json:async()=>body,
        param:key=>params[key],
        query:key=>query[key]??null,
        header:key=>key==='CF-Connecting-IP'?'127.0.0.1':null
      },
      header:(key,value)=>{headers[key]=value;},
      json:(value,status=200)=>({body:value,status,headers})
    });
  };
  const payload=(question='原始私密题干')=>({
    schemaVersion:1,
    lectures:[{id:1,name:'第一章 私有内容'}],
    questions:[{id:'PRV-alpha-Q1',lectureId:1,type:'single',question,options:['A','B'],answer:'A',explanation:'私有解析'}]
  });
  const createBank=async(uid=1,question='原始私密题干')=>{
    const bankId='alpha',version=1,bodyPayload=payload(question);
    const encrypted=await encryptPrivateBankPayload(bodyPayload,bankId,version,publicJwk);
    const body={
      bankId,version,
      metadata:{name:'内部操作系统题库',shortName:'操作系统',category:'专业课程',description:'仅限受邀用户',icon:'🔒',questionCount:1},
      crypto:encrypted
    };
    return {result:await call('POST','/api/private-banks',uid,{body}),body,bodyPayload,encrypted};
  };
  const createInvite=async(type='dynamic',options={})=>{
    return call('POST','/api/private-banks/:bankId/invites',1,{
      params:{bankId:'alpha'},
      body:{type,...options}
    });
  };
  const readSession=async(uid=1,secretKeyBinding=false)=>{
    const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
    const publicKeyRaw=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
    const digest=await crypto.subtle.digest('SHA-256',publicKeyRaw);
    const device={
      privateKey:pair.privateKey,
      publicKeyRaw,
      deviceId:Buffer.from(digest).toString('base64url')
    };
    const session=await createPrivateBankReadSession('alpha',publicJwk,device);
    const response=await call('POST','/api/private-banks/:bankId/session',uid,{
      params:{bankId:'alpha'},
      body:{sessionId:session.sessionId,clientPublicKey:session.clientPublicKey,deviceId:device.deviceId},
      secretKeyBinding
    });
    return {session,response,device};
  };
  return {sqlite,db,server,publicJwk,call,payload,createBank,createInvite,readSession,offlineSigningStore};
}

test('无效客户端临时公钥会被明确拒绝，且不会消耗一次性读取会话',async()=>{
  const f=await fixture();
  await f.createBank();
  const invalidPublicKey=new Uint8Array(65);
  invalidPublicKey[0]=4;
  const response=await f.call('POST','/api/private-banks/:bankId/session',1,{
    params:{bankId:'alpha'},
    body:{sessionId:'A'.repeat(32),clientPublicKey:Buffer.from(invalidPublicKey).toString('base64url')}
  });
  assert.equal(response.status,400);
  assert.match(response.body.error,/读取公钥无效/);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM PrivateBankSessions').get().n,0);
  f.sqlite.close();
});

test('私有题库读取会话签发 54 小时设备绑定离线授权，过期会话密文仍可在有效授权内离线解密',async()=>{
  const f=await fixture();
  await f.createBank();
  const {session,response,device}=await f.readSession(1);
  assert.equal(response.status,200);
  assert.ok(response.body.offlineLease?.token);
  const lease=await verifyPrivateBankOfflineLease(response.body.offlineLease,{
    bankId:'alpha',userId:1,deviceId:device.deviceId,version:1
  });
  assert.equal(lease.expiresAt-lease.issuedAt,54*60*60*1000);
  assert.equal(lease.bankId,'alpha');
  assert.equal(lease.userId,1);
  assert.equal(lease.deviceId,device.deviceId);
  await assert.rejects(
    verifyPrivateBankOfflineLease(response.body.offlineLease,{bankId:'alpha',userId:2,deviceId:device.deviceId,version:1}),
    /不匹配/
  );
  await assert.rejects(
    verifyPrivateBankOfflineLease(response.body.offlineLease,{bankId:'alpha',userId:1,deviceId:device.deviceId,version:1,now:lease.expiresAt}),
    /已过期/
  );
  assert.equal((await session.decrypt(response.body)).questions[0].question,'原始私密题干');
  const originalNow=Date.now;
  try{
    Date.now=()=>Date.parse(response.body.expiresAt)+1000;
    const offlinePayload=await decryptPrivateBankResponse('alpha',response.body,device.privateKey,{
      allowExpiredSession:true,
      serverPublicJwk:f.publicJwk
    });
    assert.equal(offlinePayload.questions[0].question,'原始私密题干');
  }finally{Date.now=originalNow;}
  const stored=[...f.offlineSigningStore.values()].join('');
  assert.ok(stored.length>0);
  assert.equal(stored.includes('BEGIN PRIVATE KEY'),false);
  f.sqlite.close();
});

test('离线授权续期接口只返回设备绑定凭证，不重复传输题库密文',async()=>{
  const f=await fixture();
  await f.createBank();
  const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
  const publicKeyRaw=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
  const deviceId=Buffer.from(await crypto.subtle.digest('SHA-256',publicKeyRaw)).toString('base64url');
  const response=await f.call('POST','/api/private-banks/:bankId/offline-lease',1,{
    params:{bankId:'alpha'},
    body:{clientPublicKey:Buffer.from(publicKeyRaw).toString('base64url'),deviceId}
  });
  assert.equal(response.status,200);
  assert.equal(response.body.bankId,'alpha');
  assert.equal(response.body.version,1);
  assert.ok(response.body.offlineLease?.token);
  assert.equal(Object.hasOwn(response.body,'ciphertext'),false);
  assert.equal(Object.hasOwn(response.body,'wrappedKey'),false);
  const mismatchedDevice=await f.call('POST','/api/private-banks/:bankId/offline-lease',1,{
    params:{bankId:'alpha'},
    body:{clientPublicKey:Buffer.from(publicKeyRaw).toString('base64url'),deviceId:'A'.repeat(43)}
  });
  assert.equal(mismatchedDevice.status,400);
  const lease=await verifyPrivateBankOfflineLease(response.body.offlineLease,{
    bankId:'alpha',userId:1,deviceId,version:1
  });
  assert.equal(lease.expiresAt-lease.issuedAt,54*60*60*1000);
  const denied=await f.call('POST','/api/private-banks/:bankId/offline-lease',2,{
    params:{bankId:'alpha'},
    body:{clientPublicKey:Buffer.from(publicKeyRaw).toString('base64url'),deviceId}
  });
  assert.equal(denied.status,404);
  f.sqlite.close();
});

test('D1 Worker 返回普通字节数组时可完整解封装并读取私有题库',async()=>{
  const f=await fixture({d1ArrayBlobs:true});
  const created=await f.createBank();
  assert.equal(created.result.status,201);
  const {session,response}=await f.readSession(1,true);
  assert.equal(response.status,200);
  assert.equal((await session.decrypt(response.body)).questions[0].question,'原始私密题干');
  f.sqlite.close();
});

test('D1 跨 realm ArrayBuffer BLOB 可正常解封装并读取题库',async()=>{
  const f=await fixture({crossRealmBlobs:true});
  await f.createBank();
  const {session,response}=await f.readSession(1,true);
  assert.equal(response.status,200);
  const payload=await session.decrypt(response.body);
  assert.equal(payload.questions[0].question,'原始私密题干');
  f.sqlite.close();
});

test('题库上传后 D1 只保存密文，创建者通过一次性会话解密',async()=>{
  const f=await fixture();
  const created=await f.createBank();
  assert.equal(created.result.status,201);
  assert.equal(created.result.body.bank.owner,true);
  assert.equal(created.result.body.bank.version,1);
  const row=f.sqlite.prepare('SELECT * FROM PrivateBanks WHERE bank_id=?').get('alpha');
  assert.equal(Buffer.from(row.payload_ciphertext).includes(Buffer.from('原始私密题干')),false);
  assert.equal(Buffer.from(row.payload_ciphertext).length,created.encrypted.payloadBytes+16);
  assert.equal(f.sqlite.prepare("SELECT count(*) AS n FROM pragma_table_info('PrivateBanks') WHERE name='payload_json'").get().n,0);
  const listed=await f.call('GET','/api/private-banks',1);
  assert.equal(listed.body.banks.length,1);
  assert.equal(listed.body.banks[0].role,'owner');
  assert.equal(normalizePrivateBankMetadata(listed.body.banks[0]).owner,true);
  const {session,response}=await f.readSession(1,true);
  assert.equal(response.status,200);
  assert.equal(response.headers['Cache-Control'],'no-store');
  const payload=await session.decrypt(response.body);
  assert.equal(payload.questions[0].question,'原始私密题干');
  const replay=await f.call('POST','/api/private-banks/:bankId/session',1,{
    params:{bankId:'alpha'},
    body:{sessionId:session.sessionId,clientPublicKey:session.clientPublicKey}
  });
  assert.equal(replay.status,409);
  f.sqlite.close();
});

test('没有授权的用户不能读取密文；动态邀请码只能被一个账号兑换',async()=>{
  const f=await fixture();await f.createBank();
  const denied=await f.readSession(2);
  assert.equal(denied.response.status,404);
  const invite=await f.createInvite('dynamic');
  assert.equal(invite.status,201);
  assert.match(invite.body.code,/^QB-[A-F0-9]{32}$/);
  const redeemed=await f.call('POST','/api/private-banks/redeem',2,{body:{code:invite.body.code}});
  assert.equal(redeemed.status,200);
  assert.equal(redeemed.body.alreadyUnlocked,false);
  const idempotent=await f.call('POST','/api/private-banks/redeem',2,{body:{code:invite.body.code}});
  assert.equal(idempotent.status,200);
  assert.equal(idempotent.body.alreadyUnlocked,true);
  const other=await f.call('POST','/api/private-banks/redeem',3,{body:{code:invite.body.code}});
  assert.equal(other.status,409);
  const allowed=await f.readSession(2);
  assert.equal(allowed.response.status,200);
  const row=f.sqlite.prepare('SELECT used_count,invite_type FROM PrivateInviteCodes').get();
  assert.equal(row.used_count,1);
  assert.equal(row.invite_type,'dynamic');
  f.sqlite.close();
});

test('静态邀请码可以重复兑换，支持使用人数上限和主动撤销',async()=>{
  const f=await fixture();await f.createBank();
  const invite=await f.createInvite('static',{maxUses:2});
  assert.equal(invite.status,201);
  assert.equal((await f.call('POST','/api/private-banks/redeem',2,{body:{code:invite.body.code}})).status,200);
  assert.equal((await f.call('POST','/api/private-banks/redeem',3,{body:{code:invite.body.code}})).status,200);
  const full=await f.call('POST','/api/private-banks/redeem',3,{body:{code:invite.body.code}});
  assert.equal(full.status,200);
  const otherFixture=await fixture();await otherFixture.createBank();
  const staticInvite=await otherFixture.createInvite('static',{maxUses:1});
  assert.equal((await otherFixture.call('POST','/api/private-banks/redeem',2,{body:{code:staticInvite.body.code}})).status,200);
  assert.equal((await otherFixture.call('POST','/api/private-banks/redeem',3,{body:{code:staticInvite.body.code}})).status,409);
  const revoked=await otherFixture.call('POST','/api/private-banks/:bankId/invites/:inviteId/revoke',1,{
    params:{bankId:'alpha',inviteId:staticInvite.body.invite.id}
  });
  assert.equal(revoked.status,200);
  assert.equal((await otherFixture.call('POST','/api/private-banks/redeem',3,{body:{code:staticInvite.body.code}})).status,404);
  f.sqlite.close();otherFixture.sqlite.close();
});

test('刷新动态邀请码会立即使旧码失效，静态码不会被刷新',async()=>{
  const f=await fixture();await f.createBank();
  const first=await f.createInvite('dynamic');
  const second=await f.createInvite('dynamic');
  assert.notEqual(first.body.code,second.body.code);
  assert.equal((await f.call('POST','/api/private-banks/redeem',2,{body:{code:first.body.code}})).status,404);
  assert.equal((await f.call('POST','/api/private-banks/redeem',2,{body:{code:second.body.code}})).status,200);
  const rows=f.sqlite.prepare('SELECT invite_type,revoked_at FROM PrivateInviteCodes ORDER BY created_at').all();
  assert.equal(rows.length,2);
  assert.ok(rows[0].revoked_at);
  assert.equal(rows[1].revoked_at,null);
  f.sqlite.close();
});

test('创建者可以查看并撤销授权，撤销后阻止读取但保留个人学习记录',async()=>{
  const f=await fixture();await f.createBank();
  const invite=await f.createInvite('static');
  assert.equal((await f.call('POST','/api/private-banks/redeem',2,{body:{code:invite.body.code}})).status,200);
  const grants=await f.call('GET','/api/private-banks/:bankId/grants',1,{params:{bankId:'alpha'}});
  assert.equal(grants.body.grants.length,1);
  assert.equal(grants.body.grants[0].username,'alice');
  f.sqlite.prepare('INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES(?,?,?,?)').run(2,'private-alpha','alice-event','{}');
  const otherBankId='PRV-alpha-2-Q1';
  f.sqlite.prepare('INSERT INTO UserProgress(user_id,brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history) VALUES(?,?,?,?,?,?,?)').run(2,JSON.stringify(['PRV-alpha-Q1',otherBankId,'L1-1']),JSON.stringify(['PRV-alpha-Q1',otherBankId]),JSON.stringify(['PRV-alpha-Q1',otherBankId]),JSON.stringify(['PRV-alpha-Q1',otherBankId]),JSON.stringify(['PRV-alpha-Q1',otherBankId]),JSON.stringify([{id:'private-history',questionId:'PRV-alpha-Q1',timestamp:'2026-12-06T10:00:00.000Z',isCorrect:false},{id:'other-bank-history',questionId:otherBankId,timestamp:'2026-12-06T10:00:00.000Z',isCorrect:true},{id:'public-history',questionId:'L1-1',timestamp:'2026-12-06T10:00:00.000Z'}]));
  const activeSession=await f.readSession(2);
  assert.equal(activeSession.response.status,200);
  const revoke=await f.call('DELETE','/api/private-banks/:bankId/grants/:userId',1,{params:{bankId:'alpha',userId:'2'}});
  assert.equal(revoke.status,200);
  assert.equal(f.sqlite.prepare("SELECT count(*) AS n FROM LearningEvents WHERE user_id=2 AND subject='private-alpha'").get().n,1);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM PrivateBankSessions WHERE user_id=2 AND bank_id=\'alpha\'').get().n,0);
  const progress=f.sqlite.prepare('SELECT * FROM UserProgress WHERE user_id=2').get();
  for(const field of ['brushed_ids','wrong_ids','mastered_ids','memorized_ids','favorite_ids'])assert.deepEqual(JSON.parse(progress[field]).sort(),(field==='brushed_ids'?['PRV-alpha-Q1',otherBankId,'L1-1']:['PRV-alpha-Q1',otherBankId]).sort());
  assert.deepEqual(JSON.parse(progress.history).map(item=>item.questionId).sort(),['PRV-alpha-Q1',otherBankId,'L1-1'].sort());
  assert.equal((await f.readSession(2)).response.status,404);
  assert.equal((await f.readSession(1)).response.status,200);
  f.sqlite.close();
});

test('只有创建者可以更新或删除题库，更新后版本递增',async()=>{
  const f=await fixture();await f.createBank();
  const newPayload=f.payload('更新后的私密题干');
  const encrypted=await encryptPrivateBankPayload(newPayload,'alpha',2,f.publicJwk);
  const updateBody={
    bankId:'alpha',version:2,
    metadata:{name:'更新后的题库',shortName:'操作系统',category:'专业课程',description:'更新',icon:'🔒',questionCount:1},
    crypto:encrypted
  };
  assert.equal((await f.call('PUT','/api/private-banks/:bankId',2,{params:{bankId:'alpha'},body:updateBody})).status,404);
  const updated=await f.call('PUT','/api/private-banks/:bankId',1,{params:{bankId:'alpha'},body:updateBody});
  assert.equal(updated.status,200);
  assert.equal(updated.body.bank.version,2);
  const {session,response}=await f.readSession(1);
  assert.equal(response.status,200);
  assert.equal((await session.decrypt(response.body)).questions[0].question,'更新后的私密题干');
  f.sqlite.prepare('INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES(?,?,?,?)').run(1,'private-alpha','owner-event','{}');
  f.sqlite.prepare('INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES(?,?,?,?)').run(2,'private-alpha','grantee-event','{}');
  const privateId='PRV-alpha-Q1',otherBankId='PRV-alpha-2-Q1';
  for(const userId of [1,2,3])f.sqlite.prepare('INSERT INTO UserProgress(user_id,brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history) VALUES(?,?,?,?,?,?,?)').run(userId,JSON.stringify([privateId,otherBankId,'L1-1']),JSON.stringify([privateId,otherBankId]),JSON.stringify([privateId,otherBankId]),JSON.stringify([privateId,otherBankId]),JSON.stringify([privateId,otherBankId]),JSON.stringify([{id:'private-history',questionId:privateId,timestamp:'2026-12-06T10:00:00.000Z',isCorrect:true},{id:'other-bank-history',questionId:otherBankId,timestamp:'2026-12-06T10:00:00.000Z',isCorrect:true},{id:'public-history',questionId:'L1-1',timestamp:'2026-12-06T10:00:00.000Z'}]));
  // Legacy JSON can escape ASCII characters; exact cleanup must still match.
  f.sqlite.prepare('UPDATE UserProgress SET favorite_ids=? WHERE user_id=3').run('["\\u0050RV-alpha-Q1","PRV-alpha-2-Q1"]');
  f.sqlite.prepare('INSERT INTO UserProgress(user_id,brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history) VALUES(?,?,?,?,?,?,?)').run(99,'["L1-1"]','[]','[]','[]','[]','[]');
  const unrelated=f.sqlite.prepare('SELECT * FROM UserProgress WHERE user_id=99').get();
  const deleted=await f.call('DELETE','/api/private-banks/:bankId',1,{params:{bankId:'alpha'}});
  assert.deepEqual(f.sqlite.prepare('SELECT * FROM UserProgress WHERE user_id=99').get(),unrelated);
  assert.ok(f.sqlite.prepare('EXPLAIN QUERY PLAN DELETE FROM LearningEvents WHERE subject=?').all('private-alpha').some(r=>r.detail.includes('idx_learning_events_subject')));
  assert.ok(f.sqlite.prepare('EXPLAIN QUERY PLAN SELECT user_id FROM PrivateBankProgressRefs WHERE bank_id=?').all('alpha').some(r=>r.detail.includes('SEARCH PrivateBankProgressRefs USING PRIMARY KEY (bank_id=?)')));
  assert.equal(deleted.status,200);
  assert.equal(f.sqlite.prepare("SELECT count(*) AS n FROM LearningEvents WHERE subject='private-alpha'").get().n,0);
  for(const userId of [1,2,3]){
    const progress=f.sqlite.prepare('SELECT * FROM UserProgress WHERE user_id=?').get(userId);
    for(const field of ['brushed_ids','wrong_ids','mastered_ids','memorized_ids','favorite_ids'])assert.deepEqual(JSON.parse(progress[field]),field==='brushed_ids'?[otherBankId,'L1-1']:[otherBankId]);
    const history=JSON.parse(progress.history);
    assert.deepEqual(history.map(item=>item.questionId).sort(),[otherBankId,'L1-1'].sort());
  }
  assert.equal((await f.readSession(1)).response.status,404);
  f.sqlite.close();
});

test('私有题库进度索引可回填旧 JSON 并跟踪后续变更',async()=>{
  const f=await fixture({progressIndex:false});
  f.sqlite.prepare('INSERT INTO UserProgress(user_id,brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history) VALUES(?,?,?,?,?,?,?)')
    .run(10,'["PRV-alpha-Q1"]','["PRV-beta-Q2"]','[]','[]','["\\u0050RV-alpha-Q1"]','[{"id":"history","questionId":"PRV-gamma-Q3"}]');
  f.sqlite.prepare('INSERT INTO UserProgress(user_id,brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history) VALUES(?,?,?,?,?,?,?)')
    .run(11,'["L1-1"]','[]','[]','[]','[]','[]');

  const migrationText=readFileSync(new URL('../migrations/0014_private_bank_progress_index.sql',import.meta.url),'utf8');
  f.sqlite.exec(migrationText);
  assert.deepEqual(
    f.sqlite.prepare('SELECT bank_id,user_id FROM PrivateBankProgressRefs ORDER BY bank_id,user_id').all().map(row=>[row.bank_id,row.user_id]),
    [['alpha',10],['beta',10],['gamma',10]]
  );

  f.sqlite.prepare("UPDATE UserProgress SET brushed_ids=?,wrong_ids='[]',favorite_ids='[]',history='[]' WHERE user_id=10")
    .run('["PRV-delta-Q4"]');
  assert.deepEqual(
    f.sqlite.prepare('SELECT bank_id,user_id FROM PrivateBankProgressRefs ORDER BY bank_id,user_id').all().map(row=>[row.bank_id,row.user_id]),
    [['delta',10]]
  );

  f.sqlite.prepare('INSERT INTO UserProgress(user_id,brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history) VALUES(?,?,?,?,?,?,?)')
    .run(12,'["PRV-epsilon-Q5"]','[]','[]','[]','[]','[]');
  assert.deepEqual(
    f.sqlite.prepare('SELECT bank_id,user_id FROM PrivateBankProgressRefs ORDER BY bank_id,user_id').all().map(row=>[row.bank_id,row.user_id]),
    [['delta',10],['epsilon',12]]
  );
  assert.ok(f.sqlite.prepare('EXPLAIN QUERY PLAN SELECT user_id FROM PrivateBankProgressRefs WHERE bank_id=?').all('delta')
    .some(row=>row.detail.includes('SEARCH PrivateBankProgressRefs USING PRIMARY KEY (bank_id=?)')));

  // The migration is safe to re-run and does not duplicate references.
  f.sqlite.exec(migrationText);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM PrivateBankProgressRefs').get().n,2);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM PrivateBankProgressIndexState').get().n,1);
  f.sqlite.close();
});

test('题库元数据与解密后的题目章节一致，题目编号必须归属当前题库',async()=>{
  const f=await fixture();await f.createBank();
  const {session,response}=await f.readSession(1);
  const payload=await session.decrypt(response.body);
  const meta=normalizePrivateBankMetadata({...response.body.bank,lectures:payload.lectures});
  const parsed=parsePrivateBank(payload,meta);
  assert.equal(parsed['1'][0].id,'PRV-alpha-Q1');
  const revisedMeta=normalizePrivateBankMetadata({...response.body.bank,version:2,lectures:payload.lectures});
  const revisedPayload={...payload,questions:payload.questions.map(question=>({...question,answerChangedAtVersion:2}))};
  assert.equal(parsePrivateBank(revisedPayload,revisedMeta)['1'][0].answerChangedAtVersion,2);
  assert.throws(()=>parsePrivateBank({...revisedPayload,questions:revisedPayload.questions.map(question=>({...question,answerChangedAtVersion:3}))},revisedMeta),/答案版本/);
  assert.equal(privateBankQuestionBelongs('private-alpha','PRV-alpha-Q1'),true);
  assert.equal(privateBankQuestionBelongs('private-beta','PRV-alpha-Q1'),false);
  const invalid={...payload,questions:[{...payload.questions[0],id:'PRV-beta-Q1'}]};
  assert.throws(()=>parsePrivateBank(invalid,meta),/编号/);
  assert.equal(await hashPrivateInviteCode('QB-0123456789ABCDEF0123456789ABCDEF')===await hashPrivateInviteCode('QB-0123456789ABCDEF0123456789ABCDEF'),true);
  f.sqlite.close();
});

test('私有题库公开试用按章节随机固定30题，未授权者不能读取完整正文，关闭重开和更新不换题',async()=>{
  const f=await fixture({d1ArrayBlobs:true});
  const seed=await f.createBank();
  const payload=f.payload();
  payload.lectures=[{id:1,name:'第一章'},{id:2,name:'第二章'},{id:3,name:'第三章'}];
  payload.questions=Array.from({length:35},(_,i)=>({...payload.questions[0],lectureId:i<25?1:i<30?2:3,id:'PRV-alpha-Q'+(i+1),question:'原始题'+(i+1)}));
  const body={...seed.body,version:2,metadata:{...seed.body.metadata,questionCount:35},crypto:await encryptPrivateBankPayload(payload,'alpha',2,f.publicJwk)};
  assert.equal((await f.call('PUT','/api/private-banks/:bankId',1,{params:{bankId:'alpha'},body})).status,200);
  const listing={listed:true,trialEnabled:true,description:'公开描述',contact:'联系创建者',creatorLabel:'测试'};
  const set=(uid,body)=>f.call('PUT','/api/private-banks/:bankId/listing',uid,{params:{bankId:'alpha'},body});
  const trial=uid=>f.call('GET','/api/private-banks/:bankId/trial',uid,{params:{bankId:'alpha'}});
  assert.equal((await trial(undefined)).status,404);
  {const hidden=await f.call('GET','/api/private-banks/catalog',undefined);assert.equal(hidden.status,200);assert.deepEqual(hidden.body.banks,[]);}
  assert.equal((await set(2,listing)).status,404);
  assert.equal((await set(1,listing)).status,200);
  const catalog=await f.call('GET','/api/private-banks/catalog',undefined);
  assert.equal(catalog.status,200);
  assert.equal(catalog.headers['Cache-Control'],'public, max-age=60');
  assert.equal(catalog.headers.Vary,'Origin');
  assert.equal(catalog.body.banks[0].description,'公开描述');
  assert.equal(catalog.body.banks[0].role,'locked');
  assert.equal(catalog.body.banks[0].trialCount,30);
  assert.equal(Object.hasOwn(catalog.body.banks[0],'trial_ciphertext'),false);
  const first=await trial(undefined);
  assert.equal(first.status,200);
  assert.equal(first.body.payload.questions.length,30);
  assert.equal(new Set(first.body.payload.questions.map(q=>q.id)).size,30);
  assert.deepEqual([...new Set(first.body.payload.questions.map(q=>q.lectureId))].sort(),[1,2,3]);
  assert.equal(first.body.payload.questions.filter(q=>q.lectureId===1).length,20);
  assert.deepEqual((await trial(2)).body.payload,first.body.payload);
  assert.equal((await f.readSession(2)).response.status,404);
  assert.equal((await set(1,{...listing,listed:false,trialEnabled:false})).status,200);
  assert.equal((await trial(undefined)).status,404);
  {const hidden=await f.call('GET','/api/private-banks/catalog',undefined);assert.equal(hidden.status,200);assert.deepEqual(hidden.body.banks,[]);}
  payload.questions.reverse();
  const revised={...body,version:3,crypto:await encryptPrivateBankPayload(payload,'alpha',3,f.publicJwk)};
  assert.equal((await f.call('PUT','/api/private-banks/:bankId',1,{params:{bankId:'alpha'},body:revised})).status,200);
  assert.equal((await set(1,listing)).status,200);
  assert.deepEqual((await trial(3)).body.payload,first.body.payload);
  assert.equal(f.sqlite.prepare('SELECT trial_count FROM PrivateBankListings').get().trial_count,30);
  f.sqlite.close();
});

test('永久不限人数静态共享码不受动态码刷新影响，重复兑换和创建者不消耗额度',async()=>{
  const f=await fixture();await f.createBank();
  const shared=await f.createInvite('static');
  assert.equal(shared.status,201);
  assert.equal(shared.body.invite.maxUses,null);
  const redeem=uid=>f.call('POST','/api/private-banks/redeem',uid,{body:{code:shared.body.code,expectedBankId:'alpha'}});
  const owner=await redeem(1);assert.equal(owner.status,200);assert.equal(owner.body.alreadyUnlocked,true);assert.equal(owner.body.bank.owner,true);
  await f.createInvite('dynamic');await f.createInvite('dynamic');
  const first=await redeem(2);assert.equal(first.status,200);assert.equal(first.body.alreadyUnlocked,false);
  const repeated=await redeem(2);assert.equal(repeated.status,200);assert.equal(repeated.body.alreadyUnlocked,true);
  const second=await redeem(3);assert.equal(second.status,200);assert.equal(second.body.alreadyUnlocked,false);
  const row=f.sqlite.prepare("SELECT used_count,max_uses,revoked_at FROM PrivateInviteCodes WHERE invite_type='static'").get();
  assert.equal(row.used_count,2);assert.equal(row.max_uses,null);assert.equal(row.revoked_at,null);
  assert.equal((await f.readSession(2)).response.status,200);
  assert.equal((await f.readSession(3)).response.status,200);
  f.sqlite.close();
});

test('本地模式或已撤回授权用户的学习记录不阻塞私有题库删除',async()=>{
  const f=await fixture();
  f.sqlite.exec('CREATE TABLE IF NOT EXISTS AccountConsents(user_id INTEGER PRIMARY KEY,policy_version TEXT,terms_accepted_at TEXT,transfer_accepted_at TEXT);');
  f.sqlite.exec('CREATE TABLE IF NOT EXISTS UserPresence(user_id INTEGER PRIMARY KEY,last_seen TEXT);');
  f.sqlite.exec('CREATE TABLE IF NOT EXISTS SiteSyncState(user_id INTEGER PRIMARY KEY,payload TEXT);');
  f.sqlite.exec('CREATE TABLE IF NOT EXISTS QuestionStats(question_id TEXT PRIMARY KEY,question_title TEXT,category TEXT,error_count INTEGER,total_attempts INTEGER,option_stats TEXT);');
  f.sqlite.exec('CREATE TABLE IF NOT EXISTS QuestionAttemptReceipts(user_id INTEGER,attempt_id TEXT PRIMARY KEY,question_id TEXT,is_correct INTEGER);');
  f.sqlite.exec('DROP TABLE IF EXISTS AccountPrivacyWithdrawals;');
  f.sqlite.exec(readFileSync(new URL('../migrations/0005_privacy_lifecycle.sql',import.meta.url),'utf8'));
  f.sqlite.exec(readFileSync(new URL('../migrations/0006_learning_privacy_modes.sql',import.meta.url),'utf8'));
  f.sqlite.exec(readFileSync(new URL('../migrations/0013_fix_private_bank_delete_triggers.sql',import.meta.url),'utf8'));
  f.sqlite.exec(readFileSync(new URL('../migrations/0014_private_bank_progress_index.sql',import.meta.url),'utf8'));
  await f.createBank();
  for(const uid of [2,3]){
    f.sqlite.prepare('INSERT INTO UserProgress(user_id,brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history) VALUES(?,?,?,?,?,?,?)').run(uid,'["PRV-alpha-Q1","L1-1"]','["PRV-alpha-Q1"]','[]','[]','[]','[{"id":"h1","questionId":"PRV-alpha-Q1","timestamp":"2026-12-06T10:00:00.000Z"}]');
  }
  f.sqlite.prepare('INSERT INTO AccountLearningPreferences(user_id,mode,share_stats,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP)').run(2,'local',0);
  f.sqlite.prepare("INSERT INTO AccountPrivacyWithdrawals(user_id,scope,withdrawn_at,resumed_at) VALUES(3,'all',CURRENT_TIMESTAMP,NULL)").run();
  for(const uid of [2,3]){
    assert.throws(()=>f.sqlite.prepare('UPDATE UserProgress SET history=? WHERE user_id=?').run('[]',uid));
  }
  const deleted=await f.call('DELETE','/api/private-banks/:bankId',1,{params:{bankId:'alpha'}});
  assert.equal(deleted.status,200);
  for(const uid of [2,3]){
    const row=f.sqlite.prepare('SELECT brushed_ids,wrong_ids,history FROM UserProgress WHERE user_id=?').get(uid);
    assert.deepEqual(JSON.parse(row.brushed_ids),['L1-1']);
    assert.deepEqual(JSON.parse(row.wrong_ids),[]);
    assert.deepEqual(JSON.parse(row.history),[]);
  }
  f.sqlite.close();
});


test('私有题库内部易错榜只汇总匿名聚合统计，并严格按题库授权隔离',async()=>{
  const f=await fixture();
  await f.createBank();
  f.sqlite.prepare("INSERT INTO PrivateInviteCodes(invite_id,bank_id,code_hash,invite_type) VALUES('grant-alpha','alpha',?,'static')").run('a'.repeat(64));
  f.sqlite.prepare("INSERT INTO PrivateBankGrants(user_id,bank_id,invite_id) VALUES(2,'alpha','grant-alpha')").run();

  const ownerAttempts=[
    {attemptId:'00000000-0000-4000-8000-000000000001',questionId:'PRV-alpha-Q1',version:1,isCorrect:false,answerKey:'B',statsEpoch:'epoch-1'},
    {attemptId:'00000000-0000-4000-8000-000000000002',questionId:'PRV-alpha-Q1',version:1,isCorrect:true,answerKey:'A',statsEpoch:'epoch-1'},
    {attemptId:'00000000-0000-4000-8000-000000000003',questionId:'PRV-alpha-Q1',version:1,isCorrect:false,answerKey:'忘记了',statsEpoch:'epoch-1'}
  ];
  const ownerUpload=await f.call('POST','/api/private-banks/:bankId/attempts',1,{params:{bankId:'alpha'},body:{results:ownerAttempts}});
  assert.equal(ownerUpload.status,200);
  assert.equal(ownerUpload.body.statsAck.length,3);
  const duplicate=await f.call('POST','/api/private-banks/:bankId/attempts',1,{params:{bankId:'alpha'},body:{results:[ownerAttempts[0]]}});
  assert.deepEqual(duplicate.body.statsAck,[ownerAttempts[0].attemptId]);

  const memberUpload=await f.call('POST','/api/private-banks/:bankId/attempts',2,{
    params:{bankId:'alpha'},
    body:{results:[
      {attemptId:'00000000-0000-4000-8000-000000000004',questionId:'PRV-alpha-Q1',version:1,isCorrect:false,answerKey:'CA',statsEpoch:'epoch-1'},
      {attemptId:'00000000-0000-4000-8000-000000000008',questionId:'PRV-alpha-Q1',version:1,isCorrect:false,answerKey:'invalid-text',statsEpoch:'epoch-1'}
    ]}
  });
  assert.equal(memberUpload.status,200);
  const ranking=await f.call('GET','/api/private-banks/:bankId/ranking',2,{params:{bankId:'alpha'}});
  assert.equal(ranking.status,200);
  assert.deepEqual(ranking.body.ranking,[{
    rank:1,questionId:'PRV-alpha-Q1',errorCount:4,totalAttempts:5,errorRate:80,userCount:2,optionStats:{A:1,B:1,C:1}
  }]);
  const storedCorrectKey=f.sqlite.prepare('SELECT answer_key FROM PrivateBankAttemptReceipts WHERE attempt_id=?').get('00000000-0000-4000-8000-000000000002');
  assert.equal(storedCorrectKey.answer_key,null);
  const storedInvalidKey=f.sqlite.prepare('SELECT answer_key FROM PrivateBankAttemptReceipts WHERE attempt_id=?').get('00000000-0000-4000-8000-000000000008');
  assert.equal(storedInvalidKey.answer_key,null);
  assert.equal(JSON.stringify(ranking.body).includes('原始私密题干'),false);
  assert.equal(JSON.stringify(ranking.body).includes('owner'),false);
  assert.equal(JSON.stringify(ranking.body).includes('alice'),false);
  const columns=f.sqlite.prepare("PRAGMA table_info('PrivateBankAttemptReceipts')").all().map(row=>row.name);
  assert.equal(columns.includes('user_id'),false);
  assert.equal(columns.includes('user_hash'),true);
  assert.equal(columns.includes('answer_key'),true);

  const disabled=await f.call('POST','/api/private-banks/:bankId/attempts',2,{
    params:{bankId:'alpha'},privacy:{shareStats:false,statsEpoch:null},
    body:{results:[{attemptId:'00000000-0000-4000-8000-000000000005',questionId:'PRV-alpha-Q1',version:1,isCorrect:false,statsEpoch:'epoch-1'}]}
  });
  assert.equal(disabled.status,200);
  assert.equal(disabled.body.statsAck.length,1);
  const afterDisabled=await f.call('GET','/api/private-banks/:bankId/ranking',1,{params:{bankId:'alpha'}});
  assert.equal(afterDisabled.body.ranking[0].errorCount,4);

  const forbidden=await f.call('GET','/api/private-banks/:bankId/ranking',3,{params:{bankId:'alpha'}});
  assert.equal(forbidden.status,404);
  const invalidBankQuestion=await f.call('POST','/api/private-banks/:bankId/attempts',2,{
    params:{bankId:'alpha'},
    body:{results:[{attemptId:'00000000-0000-4000-8000-000000000006',questionId:'PRV-beta-Q1',version:1,isCorrect:false,statsEpoch:'epoch-1'}]}
  });
  assert.deepEqual(invalidBankQuestion.body.statsAck,[]);

  // Fresh IDs can have a random 64-bit suffix; they are not ordinal question numbers.
  const opaqueId='PRV-alpha-Q18446744073709551615';
  const opaqueAttempt=await f.call('POST','/api/private-banks/:bankId/attempts',2,{
    params:{bankId:'alpha'},
    body:{results:[{attemptId:'00000000-0000-4000-8000-000000000009',questionId:opaqueId,version:1,isCorrect:false,answerKey:'A',statsEpoch:'epoch-1'}]}
  });
  assert.deepEqual(opaqueAttempt.body.statsAck,['00000000-0000-4000-8000-000000000009']);
  assert.equal(f.sqlite.prepare('SELECT count(*) n FROM PrivateBankAttemptReceipts WHERE bank_id=? AND question_id=?').get('alpha',opaqueId).n,1);

  f.sqlite.prepare('UPDATE PrivateBanks SET version=version+1 WHERE bank_id=?').run('alpha');
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM PrivateBankAttemptReceipts WHERE bank_id=?').get('alpha').n,6,'version changes no longer delete all receipts through a trigger');
  const staleVersion=await f.call('POST','/api/private-banks/:bankId/attempts',2,{
    params:{bankId:'alpha'},
    body:{results:[{attemptId:'00000000-0000-4000-8000-000000000007',questionId:'PRV-alpha-Q1',version:1,isCorrect:false,statsEpoch:'epoch-1'}]}
  });
  assert.equal(staleVersion.body.statsAck.length,1);
  const afterStale=await f.call('GET','/api/private-banks/:bankId/ranking',2,{params:{bankId:'alpha'}});
  assert.equal(afterStale.body.ranking[0].totalAttempts,5,'stale-version attempts are acknowledged but do not affect current-version ranking totals');
  f.sqlite.close();
});

test('更新私有题库时只保留题目身份和答案均未变化的历史作答凭证',async()=>{
  const f=await fixture();await f.createBank();
  const insert=f.sqlite.prepare('INSERT INTO PrivateBankAttemptReceipts(bank_id,attempt_id,question_id,user_hash,is_correct,answer_key) VALUES(?,?,?,?,?,?)');
  insert.run('alpha','00000000-0000-4000-8000-000000000101','PRV-alpha-Q1','a'.repeat(64),0,'B');
  insert.run('alpha','00000000-0000-4000-8000-000000000102','PRV-alpha-Q2','b'.repeat(64),0,'C');
  const payload=f.payload('原始私密题干');
  const update=await f.call('PUT','/api/private-banks/:bankId',1,{
    params:{bankId:'alpha'},
    body:{
      bankId:'alpha',version:2,
      metadata:{name:'内部操作系统题库',shortName:'操作系统',category:'专业课程',description:'更新',icon:'🔒',questionCount:1},
      crypto:await encryptPrivateBankPayload(payload,'alpha',2,f.publicJwk),
      preserveQuestionIds:['PRV-alpha-Q1']
    }
  });
  assert.equal(update.status,200);
  assert.equal(f.sqlite.prepare('SELECT count(*) n FROM PrivateBankAttemptReceipts WHERE bank_id=?').get('alpha').n,1);
  assert.equal(f.sqlite.prepare('SELECT count(*) n FROM PrivateBankAttemptReceipts WHERE bank_id=? AND question_id=?').get('alpha','PRV-alpha-Q1').n,1);
  assert.equal(f.sqlite.prepare('SELECT count(*) n FROM PrivateBankAttemptReceipts WHERE bank_id=? AND question_id=?').get('alpha','PRV-alpha-Q2').n,0);

  const changedPayload=f.payload('答案已修订的题干');
  const second=await f.call('PUT','/api/private-banks/:bankId',1,{
    params:{bankId:'alpha'},
    body:{
      bankId:'alpha',version:3,
      metadata:{name:'内部操作系统题库',shortName:'操作系统',category:'专业课程',description:'答案修订',icon:'🔒',questionCount:1},
      crypto:await encryptPrivateBankPayload(changedPayload,'alpha',3,f.publicJwk),
      preserveQuestionIds:[]
    }
  });
  assert.equal(second.status,200);
  assert.equal(f.sqlite.prepare('SELECT count(*) n FROM PrivateBankAttemptReceipts WHERE bank_id=?').get('alpha').n,0);
  f.sqlite.close();
});

test('私有题库上传和更新可保存并公开返回 hasAiExplanation 标记',async()=>{
  const f=await fixture();
  const payload1=f.payload('含 AI 解析题干');
  payload1.questions[0].explanation='【解析由AI生成】\n测试解析';
  const createRes=await f.call('POST','/api/private-banks',1,{
    body:{
      bankId:'alpha',
      version:1,
      metadata:{name:'AI 私有题库',shortName:'AI 私有',category:'专业课程',description:'测试',icon:'🔒',questionCount:1,hasAiExplanation:true},
      crypto:await encryptPrivateBankPayload(payload1,'alpha',1,f.publicJwk)
    }
  });
  assert.equal(createRes.status,201);
  assert.equal(createRes.body.bank.hasAiExplanation,true);

  const listRes=await f.call('GET','/api/private-banks',1);
  assert.equal(listRes.status,200);
  assert.equal(listRes.body.banks[0].hasAiExplanation,true);

  const listingRes=await f.call('PUT','/api/private-banks/:bankId/listing',1,{
    params:{bankId:'alpha'},
    body:{listed:true,trialEnabled:false,description:'公开展示',contact:'',creatorLabel:'测试者'}
  });
  assert.equal(listingRes.status,200);

  const catalogRes=await f.call('GET','/api/private-banks/catalog');
  assert.equal(catalogRes.status,200);
  assert.equal(catalogRes.body.banks[0].hasAiExplanation,true);

  const inviteRes=await f.createInvite('dynamic');
  const redeemRes=await f.call('POST','/api/private-banks/redeem',2,{body:{code:inviteRes.body.code}});
  assert.equal(redeemRes.status,200);
  assert.equal(redeemRes.body.bank.hasAiExplanation,true);

  const payload2=f.payload('不含 AI 解析题干');
  const updateRes=await f.call('PUT','/api/private-banks/:bankId',1,{
    params:{bankId:'alpha'},
    body:{
      bankId:'alpha',
      version:2,
      metadata:{name:'AI 私有题库',shortName:'AI 私有',category:'专业课程',description:'更新为无AI解析',icon:'🔒',questionCount:1,hasAiExplanation:false},
      crypto:await encryptPrivateBankPayload(payload2,'alpha',2,f.publicJwk)
    }
  });
  assert.equal(updateRes.status,200);
  assert.equal(updateRes.body.bank.hasAiExplanation,false);

  const catalogAfter=await f.call('GET','/api/private-banks/catalog');
  assert.equal(catalogAfter.status,200);
  assert.equal(catalogAfter.body.banks[0].hasAiExplanation,false);
  f.sqlite.close();
});

test('私有题库勘误反馈支持加密存储、创建者解密处理、匿名反馈与权限隔离',async()=>{
  const f=await fixture({crossRealmBlobs:true});
  const createRes=await f.call('POST','/api/private-banks',1,{
    body:{
      bankId:'alpha',
      version:1,
      metadata:{name:'勘误私有题库',shortName:'勘误私有',category:'专业课程',description:'测试',icon:'🔒',questionCount:1},
      crypto:await encryptPrivateBankPayload(f.payload('私有题库原题干'),'alpha',1,f.publicJwk)
    }
  });
  assert.equal(createRes.status,201);
  assert.equal(createRes.body.bank.openCorrectionCount,0);

  const invite=await f.createInvite('dynamic');
  const redeem=await f.call('POST','/api/private-banks/redeem',2,{body:{code:invite.body.code}});
  assert.equal(redeem.status,200);

  const validCorrection={
    kind:'both',
    baseline:{type:'single',options:['正确项','干扰项'],answer:[0]},
    changes:{answer:[1],explanation:'应选 B，教材第 42 页明确说明'}
  };

  // 1. 未授权用户无法提交或查看
  const unauthSubmit=await f.call('POST','/api/private-banks/:bankId/corrections',3,{
    params:{bankId:'alpha'},
    body:{questionId:'PRV-alpha-Q1',stem:'私有题库原题干',original:'暂无解析',correction:validCorrection,reason:'依据教材第42页',anonymous:false}
  });
  assert.equal(unauthSubmit.status,404);

  // 2. 已授权用户提交实名勘误，数据库密文不可包含明文
  const submitRes=await f.call('POST','/api/private-banks/:bankId/corrections',2,{
    params:{bankId:'alpha'},
    body:{questionId:'PRV-alpha-Q1',stem:'私有题库原题干',original:'暂无解析',correction:validCorrection,reason:'依据教材第42页',anonymous:false}
  });
  assert.equal(submitRes.status,201);
  assert.equal(submitRes.body.status,'open');
  const rawRow=f.sqlite.prepare('SELECT payload_ciphertext FROM PrivateBankCorrections WHERE id=?').get(submitRes.body.id);
  const rawText=Buffer.from(rawRow.payload_ciphertext).toString('utf8');
  assert.equal(rawText.includes('私有题库原题干'),false);
  assert.equal(rawText.includes('依据教材第42页'),false);

  // 3. 同一题重复待处理勘误返回 409
  const dupRes=await f.call('POST','/api/private-banks/:bankId/corrections',2,{
    params:{bankId:'alpha'},
    body:{questionId:'PRV-alpha-Q1',stem:'私有题库原题干',original:'暂无解析',correction:validCorrection,reason:'再次提交',anonymous:false}
  });
  assert.equal(dupRes.status,409);

  // 4. 非创建者不能读取题库勘误收件箱或修改状态
  const nonOwnerList=await f.call('GET','/api/private-banks/:bankId/corrections',2,{params:{bankId:'alpha'}});
  assert.equal(nonOwnerList.status,404);
  const nonOwnerStatus=await f.call('POST','/api/private-banks/:bankId/corrections/:correctionId/status',2,{
    params:{bankId:'alpha',correctionId:submitRes.body.id},
    body:{status:'resolved'}
  });
  assert.equal(nonOwnerStatus.status,404);

  // 5. 创建者在列表中看到 openCorrectionCount=1，并可解密查看
  const ownerBanks=await f.call('GET','/api/private-banks',1);
  assert.equal(ownerBanks.body.banks[0].openCorrectionCount,1);
  const unlockedBanks=await f.call('GET','/api/private-banks',2);
  assert.equal(unlockedBanks.body.banks[0].openCorrectionCount,undefined);

  const ownerList=await f.call('GET','/api/private-banks/:bankId/corrections',1,{params:{bankId:'alpha'}});
  assert.equal(ownerList.status,200);
  assert.equal(ownerList.body.items.length,1);
  assert.equal(ownerList.body.items[0].submitter,'alice');
  assert.equal(ownerList.body.items[0].stem,'私有题库原题干');
  assert.equal(ownerList.body.items[0].reason,'依据教材第42页');
  assert.deepEqual(ownerList.body.items[0].correction.changes.answer,[1]);

  // 6. 创建者标记已处理后，计数归零，且用户可再次提交新勘误（匿名）
  const resolveRes=await f.call('POST','/api/private-banks/:bankId/corrections/:correctionId/status',1,{
    params:{bankId:'alpha',correctionId:submitRes.body.id},
    body:{status:'resolved'}
  });
  assert.equal(resolveRes.status,200);
  const ownerBanksAfter=await f.call('GET','/api/private-banks',1);
  assert.equal(ownerBanksAfter.body.banks[0].openCorrectionCount,0);

  const anonRes=await f.call('POST','/api/private-banks/:bankId/corrections',2,{
    params:{bankId:'alpha'},
    body:{questionId:'PRV-alpha-Q1',stem:'私有题库原题干',original:'暂无解析',correction:validCorrection,reason:'匿名补充依据',anonymous:true}
  });
  assert.equal(anonRes.status,201);
  const ownerList2=await f.call('GET','/api/private-banks/:bankId/corrections',1,{params:{bankId:'alpha'}});
  assert.equal(ownerList2.body.items[0].id,anonRes.body.id);
  assert.equal(ownerList2.body.items[0].submitter,'匿名用户');
  assert.equal(ownerList2.body.items[0].anonymous,true);

  // 7. 用户本人可查看自己的私有勘误并撤回 open 状态的勘误
  const mineRes=await f.call('GET','/api/private-banks/corrections/mine',2);
  assert.equal(mineRes.status,200);
  assert.equal(mineRes.body.items.length,2);
  assert.equal(mineRes.body.items[0].stem,'私有题库原题干');

  const cancelRes=await f.call('POST','/api/private-banks/:bankId/corrections/:correctionId/cancel',2,{
    params:{bankId:'alpha',correctionId:anonRes.body.id}
  });
  assert.equal(cancelRes.status,200);
  assert.equal(cancelRes.body.status,'cancelled');

  // 8. 授权被撤销后，用户查询 mine 不再返回题干与理由明文
  const revokeRes=await f.call('DELETE','/api/private-banks/:bankId/grants/:userId',1,{params:{bankId:'alpha',userId:'2'}});
  assert.equal(revokeRes.status,200);
  const mineAfterRevoke=await f.call('GET','/api/private-banks/corrections/mine',2);
  assert.equal(mineAfterRevoke.status,200);
  assert.equal(mineAfterRevoke.body.items[0].stem,undefined);
  assert.equal(mineAfterRevoke.body.items[0].reason,undefined);

  // 9. 删除题库级联清理勘误记录
  const delRes=await f.call('DELETE','/api/private-banks/:bankId',1,{params:{bankId:'alpha'}});
  assert.equal(delRes.status,200);
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM PrivateBankCorrections WHERE bank_id=?').get('alpha').n,0);
  f.sqlite.close();
});
