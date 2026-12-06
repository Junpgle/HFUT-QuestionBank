import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {
  hashPrivateInviteCode,
  privateBankQuestionBelongs,
  registerPrivateBankRoutes
} from './private-banks.js';
import {normalizePrivateBankMetadata,parsePrivateBank} from '../../hfut-quiz_cf/src/utils/privateBanks.js';
import {getQuestionSubjectId} from '../../hfut-quiz_cf/src/utils/questionId.js';

function fixture(){
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec("CREATE TABLE Users(id INTEGER PRIMARY KEY,email_verified INTEGER NOT NULL); INSERT INTO Users VALUES(1,1),(2,1); CREATE TABLE AccountPrivacyWithdrawals(user_id INTEGER PRIMARY KEY,resumed_at TEXT);");
  sqlite.exec(readFileSync(new URL('../migrations/0010_private_banks.sql',import.meta.url),'utf8'));
  const db={
    prepare(sql){
      return {bind(...args){
        return {
          first:()=>sqlite.prepare(sql).get(...args)||null,
          all:()=>({results:sqlite.prepare(sql).all(...args)}),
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
  const handlers=new Map();
  registerPrivateBankRoutes({
    get:(path,handler)=>handlers.set('GET '+path,handler),
    post:(path,handler)=>handlers.set('POST '+path,handler)
  });
  const call=(method,path,uid,{body=null,params={}}={})=>{
    const headers={};
    return handlers.get(method+' '+path)({
      env:{DB:db,QBANK_PRIVATE_BANK_REDEEM_LIMIT:{limit:async()=>({success:true})}},
      get:()=>({id:uid}),
      req:{
        json:async()=>body,
        param:key=>params[key],
        header:()=>null
      },
      header:(key,value)=>{headers[key]=value;},
      json:(value,status=200)=>({body:value,status,headers})
    });
  };
  const addBank=()=>sqlite.prepare(
    'INSERT INTO PrivateBanks(bank_id,name,short_name,category,description,icon,question_count,version,lectures_json,payload_json,payload_bytes,payload_sha256,is_active) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,1)'
  ).run(
    'alpha','内部操作系统题库','操作系统','专业课程','仅限受邀用户','🔒',2,1,
    JSON.stringify([{id:1,name:'第一章'}]),
    JSON.stringify({schemaVersion:1,lectures:[{id:1,name:'第一章'}],questions:[]}),
    100,'a'.repeat(64)
  );
  const addInvite=async(code,options={})=>{
    const hash=await hashPrivateInviteCode(code);
    sqlite.prepare('INSERT INTO PrivateInviteCodes(invite_id,bank_id,code_hash,max_uses,used_count,expires_at,revoked_at) VALUES(?,?,?,?,?,?,?)').run(
      options.id||'invite-alpha','alpha',hash,options.maxUses??null,options.usedCount??0,options.expiresAt??null,options.revokedAt??null
    );
  };
  return {sqlite,db,call,addBank,addInvite};
}

test('redeeming an invite grants only the matching account and is idempotent',async()=>{
  const f=fixture();f.addBank();
  const code='QB-0123456789ABCDEF0123456789ABCDEF';
  await f.addInvite(code,{maxUses:1});
  const first=await f.call('POST','/api/private-banks/redeem',1,{body:{code}});
  assert.equal(first.status,200);
  assert.equal(first.body.alreadyUnlocked,false);
  assert.equal(first.body.bank.id,'private-alpha');
  assert.equal(first.headers['Cache-Control'],'no-store');

  const repeated=await f.call('POST','/api/private-banks/redeem',1,{body:{code}});
  assert.equal(repeated.status,200);
  assert.equal(repeated.body.alreadyUnlocked,true);
  assert.equal(f.sqlite.prepare('SELECT used_count FROM PrivateInviteCodes').get().used_count,1);

  const other=await f.call('POST','/api/private-banks/redeem',2,{body:{code}});
  assert.equal(other.status,409);
  const list=await f.call('GET','/api/private-banks',1);
  assert.equal(list.body.banks.length,1);
  const otherList=await f.call('GET','/api/private-banks',2);
  assert.equal(otherList.body.banks.length,0);
  f.sqlite.close();
});

test('private bank payload is never returned without an active grant',async()=>{
  const f=fixture();f.addBank();
  const code='QB-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  await f.addInvite(code);
  const denied=await f.call('GET','/api/private-banks/:bankId',2,{params:{bankId:'alpha'}});
  assert.equal(denied.status,404);
  await f.call('POST','/api/private-banks/redeem',1,{body:{code}});
  const allowed=await f.call('GET','/api/private-banks/:bankId',1,{params:{bankId:'alpha'}});
  assert.equal(allowed.status,200);
  assert.equal(allowed.body.payload.schemaVersion,1);
  assert.equal(allowed.headers['Cache-Control'],'no-store');
  f.sqlite.prepare("UPDATE PrivateBankGrants SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=1 AND bank_id='alpha'").run();
  const revoked=await f.call('GET','/api/private-banks/:bankId',1,{params:{bankId:'alpha'}});
  assert.equal(revoked.status,404);
  f.sqlite.close();
});

test('revoking a grant remains possible after privacy withdrawal, but reactivation is blocked',async()=>{
  const f=fixture();f.addBank();
  const code='QB-DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD';
  await f.addInvite(code);
  assert.equal((await f.call('POST','/api/private-banks/redeem',1,{body:{code}})).status,200);
  f.sqlite.prepare('INSERT INTO AccountPrivacyWithdrawals(user_id,resumed_at) VALUES(1,NULL)').run();
  assert.doesNotThrow(()=>f.sqlite.prepare("UPDATE PrivateBankGrants SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=1 AND bank_id='alpha'").run());
  assert.throws(()=>f.sqlite.prepare("UPDATE PrivateBankGrants SET revoked_at=NULL WHERE user_id=1 AND bank_id='alpha'").run());
  f.sqlite.close();
});

test('expired and revoked invite codes cannot grant access',async()=>{
  const f=fixture();f.addBank();
  await f.addInvite('QB-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',{id:'expired',expiresAt:'2000-01-01T00:00:00.000Z'});
  await f.addInvite('QB-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',{id:'revoked',revokedAt:'2026-01-01T00:00:00.000Z'});
  const expired=await f.call('POST','/api/private-banks/redeem',1,{body:{code:'QB-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'}});
  const revoked=await f.call('POST','/api/private-banks/redeem',1,{body:{code:'QB-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC'}});
  assert.equal(expired.status,409);
  assert.equal(revoked.status,409);
  const malformed=await f.call('POST','/api/private-banks/redeem',1,{body:{code:'not-an-invite'}});
  assert.equal(malformed.status,400);
  f.sqlite.close();
});

test('temporary upload chunks assemble in order into one complete payload',()=>{
  const f=fixture();
  f.sqlite.prepare('INSERT INTO PrivateBankUploadChunks(upload_id,chunk_index,chunk_text) VALUES(?,?,?)').run('upload-1',1,'"questions":[]}');
  f.sqlite.prepare('INSERT INTO PrivateBankUploadChunks(upload_id,chunk_index,chunk_text) VALUES(?,?,?)').run('upload-1',0,'{"schemaVersion":1,');
  const row=f.sqlite.prepare("SELECT group_concat(chunk_text,'' ORDER BY chunk_index) AS payload FROM PrivateBankUploadChunks WHERE upload_id=?").get('upload-1');
  assert.equal(row.payload,'{"schemaVersion":1,"questions":[]}');
  f.sqlite.prepare('DELETE FROM PrivateBankUploadChunks WHERE upload_id=?').run('upload-1');
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM PrivateBankUploadChunks').get().n,0);
  f.sqlite.close();
});

test('private question IDs map to their owning bank',()=>{
  assert.equal(getQuestionSubjectId('PRV-alpha-Q1'),'private-alpha');
  assert.equal(getQuestionSubjectId('PRV-alpha-Q2'),'private-alpha');
  assert.equal(privateBankQuestionBelongs('private-alpha','PRV-alpha-Q2'),true);
  assert.equal(privateBankQuestionBelongs('private-alpha','PRV-alpha-Q300'),true);
  assert.equal(privateBankQuestionBelongs('private-beta','PRV-alpha-Q1'),false);
});

test('private payload parser validates IDs and groups questions by chapter',()=>{
  const meta=normalizePrivateBankMetadata({
    bankId:'alpha',privateBank:true,name:'内部题库',questionCount:1,version:1,
    lectures:[{id:1,name:'第一章'}]
  });
  const payload={
    schemaVersion:1,
    lectures:[{id:1,name:'第一章'}],
    questions:[{
      id:'PRV-alpha-Q1',lectureId:1,type:'single',question:'下列哪项正确？',
      options:['甲','乙'],rawAnswer:[0],explanation:'这是解析。'
    }]
  };
  const parsed=parsePrivateBank(payload,meta);
  assert.equal(parsed[1].length,1);
  assert.equal(parsed[1][0].id,'PRV-alpha-Q1');
  assert.equal(Array.isArray(parsed[1][0].memoryKeywords),true);
  assert.throws(()=>parsePrivateBank({...payload,questions:[{...payload.questions[0],id:'PRV-beta-Q1'}]},meta));
});
