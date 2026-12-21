import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {Hono} from 'hono';
import bcrypt from 'bcryptjs';
import {registerAccountPrivacyRoutes,validConsent,POLICY_VERSION,privacyStatus,readPrivacyStatus,isAccountRightsPath} from './account-privacy.js';

function setup(){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
 db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0002_question_attempt_receipts.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0004_account_privacy.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0005_privacy_lifecycle.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0006_learning_privacy_modes.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0008_bank_contributions.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0009_study_time.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0010_private_banks.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0011_bank_contribution_chunks.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../migrations/0013_fix_private_bank_delete_triggers.sql',import.meta.url),'utf8'));
 const hash=bcrypt.hashSync('my-test-password',4);
 for(const i of [1,2]){
  db.prepare('INSERT INTO Users(id,username,email,password_hash,email_verified) VALUES(?,?,?,?,1)').run(i,'u'+i,'u'+i+'@test.example',hash);
  db.prepare('INSERT INTO UserPresence(user_id) VALUES(?)').run(i);
  db.prepare('INSERT INTO UserProgress(user_id) VALUES(?)').run(i);
  db.prepare('INSERT INTO Comments(id,question_id,user_id,content) VALUES(?,?,?,?)').run(i,'L1-1',i,'note');
  db.prepare('INSERT INTO Explanations(id,question_id,user_id,content) VALUES(?,?,?,?)').run(i,'L1-1',i,'note');
  db.prepare('INSERT INTO CommentLikes(user_id,comment_id) VALUES(?,?)').run(i,3-i);
  db.prepare('INSERT INTO ExplanationLikes(user_id,explanation_id) VALUES(?,?)').run(i,3-i);
  db.prepare('INSERT INTO SiteSyncState(user_id,payload) VALUES(?,?)').run(i,'{}');
  db.prepare('INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES(?,?,?,?)').run(i,'innovation','e'+i,'{}');
  db.prepare('INSERT INTO QuestionAttemptReceipts(user_id,attempt_id,question_id,is_correct) VALUES(?,?,?,1)').run(i,'a'+i,'L1-1');
  db.prepare('INSERT INTO PasswordResetRequests(user_id,code_hash,expires_at,last_sent_at,window_start) VALUES(?,?,?,?,?)').run(i,'hash',100,1,1);
 }
 const adapter={prepare(sql){return {bind(...args){return {sql,async first(){return db.prepare(sql).get(...args)||null;},async all(){return {results:db.prepare(sql).all(...args)};},async run(){const result=db.prepare(sql).run(...args);return {meta:{changes:Number(result.changes)}};}};}};},async batch(stmts){db.exec('BEGIN');try{const out=[];for(const s of stmts)out.push(/^\s*SELECT/i.test(s.sql)?await s.all():await s.run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const app=new Hono();
 app.use('*',async(c,next)=>{const uid=Number(c.req.header('X-Test-User'));if(uid)c.set('user',{id:uid,token_version:0});await next();});
 const invalidated=[];
 registerAccountPrivacyRoutes(app,{bcrypt,verifyLegacyPassword:()=>false,invalidateAuthState:uid=>invalidated.push(uid)});
 async function call(path,body,uid=1){
  const res=await app.request('http://test/api/account/'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json','X-Test-User':String(uid)},...(body===undefined?{}:{body:JSON.stringify(body)})},{DB:adapter});
  return {status:res.status,data:await res.json()};
 }
 return {db,call,invalidated};
}
test('consent requires explicit separate consent and exact version',()=>{assert.equal(validConsent({policyVersion:POLICY_VERSION,consent:true,transferConsent:true}),true);assert.equal(validConsent({policyVersion:POLICY_VERSION,consent:true}),false);assert.equal(validConsent({policyVersion:'old',consent:true,transferConsent:true}),false);});
test('v3 consent is outdated under v4 and disables cloud sync and statistics until re-confirmed',()=>{const status=privacyStatus({policy_version:'2026-11-29-v3',terms_accepted_at:'2026-11-29 01:00:00',transfer_accepted_at:'2026-11-29 01:00:00',mode:'cloud',share_stats:1,stats_epoch:'old-epoch'});assert.equal(status.version,POLICY_VERSION);assert.equal(status.state,'outdated');assert.equal(status.accountAccepted,false);assert.equal(status.accepted,false);assert.equal(status.cloudSync,false);assert.equal(status.shareStats,false);});
test('account deletion requires authentication, explicit confirmation and password; cleans only target account',async()=>{
 const {db,call}=setup();
 assert.equal((await call('delete',{confirm:true,password:'my-test-password'},0)).status,401);
 assert.equal((await call('delete',{password:'my-test-password'})).status,400);
 assert.equal((await call('delete',{confirm:true,password:'wrong'})).status,403);
 assert.equal((await call('privacy',{policyVersion:POLICY_VERSION,consent:true,transferConsent:true,mode:'cloud',shareStats:true})).status,200);
 assert.equal((await call('privacy')).data.accepted,true);
 db.prepare('INSERT INTO StudyTimeDays(user_id,day,payload) VALUES(?,?,?)').run(1,20000,'[]');
 db.prepare('INSERT INTO PrivateBanks(bank_id,owner_id,name,category,question_count,version,payload_ciphertext,payload_iv,wrapped_content_key,upload_public_key,upload_salt,upload_wrap_iv,payload_bytes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run('alpha',1,'内部题库','专业课程',1,1,new Uint8Array([1]),new Uint8Array(12),new Uint8Array(48),new Uint8Array(65),new Uint8Array(16),new Uint8Array(12),1);
 db.prepare('INSERT INTO PrivateInviteCodes(invite_id,bank_id,code_hash,invite_type) VALUES(?,?,?,?)').run('invite-alpha','alpha','invite-hash','static');
 db.prepare('INSERT INTO PrivateBankGrants(user_id,bank_id,invite_id) VALUES(?,?,?)').run(1,'alpha','invite-alpha');
 db.prepare('INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES(?,?,?,?)').run(2,'private-alpha','grantee-private-event','{}');
 db.prepare('INSERT INTO BankContributions(id,user_id,name,contributor,question_count,payload) VALUES(?,?,?,?,?,?)').run('contrib-alpha',1,'投稿题库','Junpgle',1,'{"questions":[],"_storage":{"mode":"chunks","chunkCount":1}}');
 const chunkPayload='[{"type":"judgment","question":"分片测试","answer":true}]';
 db.prepare('INSERT INTO BankContributionChunks(contribution_id,chunk_index,question_count,payload,payload_bytes,sha256) VALUES(?,?,?,?,?,?)').run('contrib-alpha',0,1,chunkPayload,new TextEncoder().encode(chunkPayload).length,'a'.repeat(64));
 assert.equal((await call('export?section=studyTime')).data.items.length,1);
 assert.equal((await call('export?section=privateBankGrants')).data.items.length,1);
 const exportedBanks=(await call('export?section=bankContributions')).data.items;
 assert.equal(exportedBanks.length,1);
 assert.equal(exportedBanks[0].chunks.length,1);
 assert.equal(exportedBanks[0].chunks[0].payload,chunkPayload);
 assert.equal((await call('delete',{confirm:true,password:'my-test-password'})).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM Users').get().n,1);
 assert.equal(db.prepare('SELECT count(*) n FROM StudyTimeDays WHERE user_id=1').get().n,0);
 assert.equal(db.prepare('SELECT id FROM Users').get().id,2);
 assert.equal(db.prepare('SELECT count(*) n FROM PrivateBankGrants WHERE user_id=1').get().n,0);
 assert.equal(db.prepare('SELECT count(*) n FROM BankContributionChunks WHERE contribution_id=?').get('contrib-alpha').n,0);
 assert.equal(db.prepare("SELECT count(*) n FROM LearningEvents WHERE subject='private-alpha'").get().n,0);
 for(const table of ['UserProgress','UserPresence','Comments','Explanations','CommentLikes','ExplanationLikes','SiteSyncState','LearningEvents','QuestionAttemptReceipts','PasswordResetRequests','AccountConsents','AccountDeleteRate']){
  assert.equal(db.prepare('SELECT count(*) n FROM '+table+' WHERE user_id=1').get().n,0,table);
 }
 for(const table of ['UserProgress','UserPresence','Comments','Explanations','SiteSyncState','LearningEvents','QuestionAttemptReceipts','PasswordResetRequests'])assert.equal(db.prepare('SELECT count(*) n FROM '+table+' WHERE user_id=2').get().n,1,table);
 assert.equal(db.prepare('SELECT count(*) n FROM CommentLikes WHERE comment_id=1').get().n,0);
 assert.equal(db.prepare('SELECT count(*) n FROM ExplanationLikes WHERE explanation_id=1').get().n,0);
 assert.equal(db.prepare('SELECT total_attempts FROM QuestionStats WHERE question_id=?').get('L1-1').total_attempts,2);
 assert.throws(()=>db.prepare('INSERT INTO UserPresence(user_id) VALUES(1)').run());
 assert.throws(()=>db.prepare('INSERT INTO UserProgress(user_id) VALUES(1)').run());
 assert.equal((await call('delete',{confirm:true,password:'my-test-password'})).status,401);
});
test('password attempts are rate-limited',async()=>{const {call}=setup();for(let i=0;i<5;i++)assert.equal((await call('delete',{confirm:true,password:'wrong'})).status,403);assert.equal((await call('delete',{confirm:true,password:'my-test-password'})).status,429);});

test('old accounts, withdrawal and re-consent are enforced; rights remain accessible',async()=>{
 const {db,call}=setup();
 assert.equal((await readPrivacyStatus({prepare:sql=>({bind:(...args)=>({first:async()=>db.prepare(sql).get(...args)})})},1)).state,'pending');
 assert.equal((await call('privacy',{policyVersion:POLICY_VERSION,consent:true,transferConsent:true,mode:'cloud',shareStats:true})).data.accepted,true);
 assert.equal((await call('privacy/withdraw',{scope:'transfer',confirm:true})).data.state,'withdrawn');
 assert.equal((await call('privacy')).data.withdrawal.scope,'transfer');
 assert.equal(db.prepare('SELECT count(*) n FROM UserPresence WHERE user_id=1').get().n,0);
 assert.throws(()=>db.prepare('INSERT INTO UserPresence(user_id) VALUES(1)').run());
 assert.throws(()=>db.prepare('UPDATE UserProgress SET history=? WHERE user_id=1').run('[]'));
 assert.throws(()=>db.prepare('INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES(?,?,?,?)').run(1,'innovation','blocked','{}'));
 assert.equal(db.prepare('SELECT count(*) n FROM UserProgress WHERE user_id=1').get().n,1);
 assert.equal((await call('export?section=profile')).data.items[0].username,'u1');
 assert.equal(Object.hasOwn((await call('export?section=profile')).data.items[0],'password_hash'),false);
 assert.equal((await call('export?section=learning')).data.items.length,1);
 assert.equal((await call('export?section=profile',undefined,0)).status,401);
 assert.equal((await call('export?section=Users')).status,400);
 assert.equal((await call('privacy',{policyVersion:'old',consent:true,transferConsent:true})).status,400);
 assert.equal((await call('privacy',{policyVersion:POLICY_VERSION,consent:true,transferConsent:true,mode:'cloud',shareStats:true})).data.accepted,true);
 assert.ok((await call('privacy')).data.withdrawal.resumed_at);
 assert.doesNotThrow(()=>db.prepare('INSERT INTO UserPresence(user_id) VALUES(1)').run());
 assert.equal((await call('privacy/withdraw',{scope:'all',confirm:true})).data.state,'withdrawn');
 assert.equal((await call('delete',{confirm:true,password:'my-test-password'})).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM AccountPrivacyWithdrawals WHERE user_id=1').get().n,0);
 for(const p of ['/api/account/privacy','/api/account/privacy/withdraw','/api/account/export','/api/account/delete'])assert.equal(isAccountRightsPath(p),true);
 for(const p of ['/api/sync-all','/api/learning/events','/api/site-sync/exchange','/api/heartbeat','/api/userProgress'])assert.equal(isAccountRightsPath(p),false);
});

test('local mode preserves account access and rejects cloud writes; stats preference is independent',async()=>{
 const {db,call}=setup();
 const s=await call('privacy',{policyVersion:POLICY_VERSION,consent:true,transferConsent:true,mode:'local',shareStats:true});assert.equal(s.status,200);assert.equal(s.data.accepted,true);assert.equal(s.data.cloudSync,false);assert.equal(s.data.shareStats,true);assert.ok(s.data.statsEpoch);
 assert.throws(()=>db.prepare('UPDATE UserProgress SET history=? WHERE user_id=1').run('[]'));
 assert.throws(()=>db.prepare('INSERT INTO LearningEvents(user_id,subject,event_id,payload) VALUES(?,?,?,?)').run(1,'innovation','blocked-local','{}'));
 assert.throws(()=>db.prepare('INSERT INTO StudyTimeDays(user_id,day,payload) VALUES(?,?,?)').run(1,20000,'[]'));
 const off=await call('privacy',{policyVersion:POLICY_VERSION,mode:'local',shareStats:false});assert.equal(off.data.shareStats,false);assert.equal(off.data.accepted,true);assert.equal(off.data.statsEpoch,null);
 const cloud=await call('privacy',{policyVersion:POLICY_VERSION,mode:'cloud',shareStats:false});assert.equal(cloud.data.cloudSync,true);assert.doesNotThrow(()=>db.prepare('UPDATE UserProgress SET history=? WHERE user_id=1').run('[]'));
 const id='00000000-0000-4000-8000-000000000123';const stmt=db.prepare('INSERT OR IGNORE INTO AnonymousAttemptReceipts(attempt_id,question_id,question_title,category,is_correct,answer_key) VALUES(?,?,?,?,?,?)');stmt.run(id,'L1-1','题','第一讲',0,'A');stmt.run(id,'L1-1','题','第一讲',0,'A');const receipt=db.prepare('SELECT * FROM AnonymousAttemptReceipts WHERE attempt_id=?').get(id);assert.equal(receipt.question_id,null);assert.equal(receipt.is_correct,null);assert.equal(db.prepare('SELECT count(*) n FROM AnonymousAttemptReceiptIds WHERE attempt_id=?').get(id).n,1);assert.equal(db.prepare('SELECT total_attempts FROM QuestionStats WHERE question_id=?').get('L1-1').total_attempts,3);
});

test('撤回账号授权时取消投稿并清理尚未处理的题库分片',async()=>{
 const {db,call}=setup();
 db.prepare('INSERT INTO BankContributions(id,user_id,name,contributor,question_count,payload,status) VALUES(?,?,?,?,?,?,?)').run('withdraw-contribution',1,'待处理题库','Junpgle',1,'{"questions":[],"_storage":{"mode":"chunks"}}','pending');
 const payload='[{"type":"judgment","question":"待清理","answer":true}]';
 db.prepare('INSERT INTO BankContributionChunks(contribution_id,chunk_index,question_count,payload,payload_bytes,sha256) VALUES(?,?,?,?,?,?)').run('withdraw-contribution',0,1,payload,new TextEncoder().encode(payload).length,'b'.repeat(64));
 const result=await call('privacy/withdraw',{scope:'transfer',confirm:true});
 assert.equal(result.status,200);
 assert.equal(db.prepare('SELECT status FROM BankContributions WHERE id=?').get('withdraw-contribution').status,'cancelled');
 assert.equal(db.prepare('SELECT count(*) n FROM BankContributionChunks WHERE contribution_id=?').get('withdraw-contribution').n,0);
 db.close();
});

test('撤回账号授权时取消尚未处理的站内反馈',async()=>{
 const {db,call}=setup();
 db.prepare('INSERT INTO SiteFeedback(id,user_id,type,title,description,contributor,status) VALUES(?,?,?,?,?,?,?)').run('fb-pending',1,'bug','待取消的反馈','这是一段足够长的反馈描述内容','u1','pending');
 db.prepare('INSERT INTO SiteFeedback(id,user_id,type,title,description,contributor,status,issue_number) VALUES(?,?,?,?,?,?,?,?)').run('fb-open',1,'feature','已公开的反馈','这是一段足够长的反馈描述内容','u1','open',42);
 const exported=(await call('export?section=feedback')).data.items;
 assert.equal(exported.length,2);
 const result=await call('privacy/withdraw',{scope:'transfer',confirm:true});
 assert.equal(result.status,200);
 assert.equal(db.prepare('SELECT status FROM SiteFeedback WHERE id=?').get('fb-pending').status,'cancelled');
 assert.equal(db.prepare('SELECT status FROM SiteFeedback WHERE id=?').get('fb-open').status,'open');
 db.close();
});

test('本地模式拥有私有题库且有作答记录时仍可顺利注销账号',async()=>{
 const {db,call,invalidated}=setup();
 assert.equal((await call('privacy',{policyVersion:POLICY_VERSION,consent:true,transferConsent:true,mode:'local',shareStats:false})).status,200);
 db.prepare('INSERT INTO PrivateBanks(bank_id,owner_id,name,category,question_count,version,payload_ciphertext,payload_iv,wrapped_content_key,upload_public_key,upload_salt,upload_wrap_iv,payload_bytes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run('alpha',1,'本地私有','专业课程',1,1,new Uint8Array([1]),new Uint8Array(12),new Uint8Array(48),new Uint8Array(65),new Uint8Array(16),new Uint8Array(12),1);
 db.prepare('UPDATE UserProgress SET brushed_ids=? WHERE user_id=2').run('["PRV-alpha-Q1","L1-1"]');
 db.prepare('INSERT INTO AccountLearningPreferences(user_id,mode,share_stats,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP)').run(2,'local',0);
 assert.equal((await call('delete',{confirm:true,password:'my-test-password'})).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM Users WHERE id=1').get().n,0);
 assert.deepEqual(JSON.parse(db.prepare('SELECT brushed_ids FROM UserProgress WHERE user_id=2').get().brushed_ids),['L1-1']);
 assert.ok(invalidated.includes(1));
 db.close();
});
