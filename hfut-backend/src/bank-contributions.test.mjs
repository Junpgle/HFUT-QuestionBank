import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {registerBankContributionRoutes} from './bank-contributions.js';

const secret='a'.repeat(40),base='/api/bank-contributions',jobs='/api/bank-contribution-jobs';
const q={type:'single',question:'TCP?',options:['一','二'],answer:'B'};
const form={name:'计算机网络',category:'专业课程',sourceType:'个人整理',source:'原创练习',license:'允许公开',contributor:'学习者',hasRights:true,publishConsent:true,questions:[q]};
function fixture({dispatchResult='requested',dispatchError=false}={}){
 const dispatchCalls=[];
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec('PRAGMA foreign_keys=ON; CREATE TABLE Users(id INTEGER PRIMARY KEY,email_verified INTEGER); INSERT INTO Users VALUES(1,1),(2,1); CREATE TABLE AccountPrivacyWithdrawals(user_id INTEGER,resumed_at TEXT);');
 sqlite.exec(readFileSync(new URL('../migrations/0008_bank_contributions.sql',import.meta.url),'utf8'));
 sqlite.exec(readFileSync(new URL('../migrations/0011_bank_contribution_chunks.sql',import.meta.url),'utf8'));
 const db={
  prepare(sql){const bound=(...args)=>({run:async()=>({meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}}),first:async()=>sqlite.prepare(sql).get(...args),all:async()=>({results:sqlite.prepare(sql).all(...args)})});return {...bound(),bind:bound};},
  async batch(statements){sqlite.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sqlite.exec('COMMIT');return results;}catch(error){sqlite.exec('ROLLBACK');throw error;}}
 };
 const routes=new Map();
 registerBankContributionRoutes({get:(p,h)=>routes.set('GET '+p,h),post:(p,h)=>routes.set('POST '+p,h)},{dispatch:async()=>{dispatchCalls.push(true);if(dispatchError)throw Error('offline');return dispatchResult;}});
 const call=(method,path,data,uid=1,token='')=>routes.get(method+' '+path)({env:{DB:db,QBANK_CORRECTION_SECRET:secret},get:()=>({id:uid}),req:{text:async()=>JSON.stringify(data),header:k=>k==='Authorization'?token:undefined},header:()=>{},json:(data,status=200)=>({status,data})});
 const machine=(method,data)=>call(method,jobs,data,0,'Bearer '+secret);
 return {call,machine,sqlite,dispatchCalls};
}
test('投稿鉴权、格式校验、账号隔离、限频和撤回',async()=>{
 const f=fixture();
 assert.equal((await f.call('POST',base,form,0)).status,401);
 assert.equal((await f.call('POST',base,{...form,questions:[{...q,answer:'D'}]})).status,400);
 assert.equal((await f.call('POST',base,{...form,publishConsent:false})).status,400);
 const r=await f.call('POST',base,form);assert.equal(r.status,201);const id=r.data.id;
 assert.equal((await f.call('POST',base,form)).status,409);
 assert.equal((await f.call('GET',base,undefined,2)).data.items.length,0);
 assert.equal((await f.call('POST',base+'/cancel',{id},2)).status,409);
 assert.equal((await f.call('POST',base+'/cancel',{id})).status,200);
 assert.equal((await f.call('GET',base)).data.items[0].status,'cancelled');
 assert.equal((await f.call('POST',base,{...form,name:'第二门'})).status,201);
 assert.equal((await f.call('POST',base,{...form,name:'第三门'})).status,201);
 assert.equal((await f.call('POST',base,{...form,name:'第四门'})).status,409);
 f.sqlite.close();
});
test('机器接口隔离，单个待审 PR，重复领取可恢复，注销与撤回阻断发布',async()=>{
 const f=fixture();
 const id=(await f.call('POST',base,form)).data.id;
 const other=(await f.call('POST',base,{...form,name:'其他'},2)).data.id;
 assert.equal((await f.call('GET',jobs)).status,401);
 assert.equal((await f.machine('GET')).data.items[0].id,id);
 const claim=await f.machine('POST',{id,action:'claim'});
 assert.equal(claim.status,200);
 assert.equal(claim.data.submission.questions[0].rawAnswer[0],1);
 assert.equal(Object.hasOwn(claim.data.submission,'user_id'),false);
 assert.equal((await f.machine('POST',{id:other,action:'claim'})).status,409);
 assert.equal((await f.machine('POST',{id,action:'check'})).status,200);
 assert.equal((await f.machine('POST',{id,action:'claim'})).status,200);
 assert.equal((await f.call('POST',base+'/cancel',{id})).status,409);
 assert.equal((await f.machine('POST',{id,action:'review',pr:42})).status,200);
 assert.equal((await f.machine('POST',{id,action:'merged',pr:43})).status,409);
 assert.equal((await f.machine('POST',{id,action:'merged',pr:42})).status,200);
 assert.equal((await f.machine('POST',{id:other,action:'claim'})).status,200);
 f.sqlite.exec('DELETE FROM Users WHERE id=2');
 assert.equal((await f.machine('POST',{id:other,action:'check'})).status,409);
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM BankContributions WHERE user_id=2').get().n,0);
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM BankContributionChunks WHERE contribution_id=?').get(other).n,0);
 f.sqlite.close();
});

test('增量投稿采用独立接口，目标校验与无新增反馈',async()=>{
 const f=fixture();
 const input={...form,name:'创新创业',targetSubject:'innovation'};
 assert.equal((await f.call('POST',base,input)).status,400);
 assert.equal((await f.call('POST',base+'/append',form)).status,400);
 assert.equal((await f.call('POST',base+'/append',{...input,targetSubject:'../../invalid'})).status,400);
 const r=await f.call('POST',base+'/append',input);assert.equal(r.status,201);assert.equal(r.data.targetSubject,'innovation');
 const claim=await f.machine('POST',{id:r.data.id,action:'claim'});
 assert.equal(claim.data.submission.targetSubject,'innovation');
 assert.equal((await f.machine('POST',{id:r.data.id,action:'reject',note:'没有新增题目'})).status,200);
 const row=(await f.call('GET',base)).data.items[0];
 assert.equal(row.target_subject,'innovation');assert.equal(row.status,'closed');assert.equal(row.review_note,'没有新增题目');
 f.sqlite.close();
});

test('仅成功入队触发审核；通知失败时返回成功且不丢失投稿',async()=>{
 const f=fixture({dispatchError:true});
 assert.equal((await f.call('POST',base,form,0)).status,401);
 assert.equal((await f.call('POST',base,{...form,publishConsent:false})).status,400);
 assert.equal(f.dispatchCalls.length,0);
 const r=await f.call('POST',base,form);
 assert.equal(r.status,201);assert.equal(r.data.reviewTrigger,'manual');
 assert.equal(f.dispatchCalls.length,1);
 assert.equal((await f.call('POST',base,form)).status,409);
 assert.equal(f.dispatchCalls.length,1);
 assert.equal((await f.machine('GET')).data.items[0].id,r.data.id);
 const other=await f.call('POST',base+'/append',{...form,name:'创新创业',targetSubject:'innovation'});
 assert.equal(other.status,201);assert.equal(f.dispatchCalls.length,2);
 f.sqlite.close();
 const g=fixture();assert.equal((await g.call('POST',base,form)).data.reviewTrigger,'requested');g.sqlite.close();
});

test('可选 GitHub 主页与共同作者授权通过 D1 队列保留，拒绝未授权或恶意地址',async()=>{
 const f=fixture();
 const input={...form,githubProfile:'https://github.com/Example-User/',githubCoauthorConsent:true};
 assert.equal((await f.call('POST',base,{...input,githubCoauthorConsent:false})).status,400);
 assert.equal((await f.call('POST',base,{...input,githubProfile:'https://example.com/user'})).status,400);
 const r=await f.call('POST',base,input);assert.equal(r.status,201);
 const claim=await f.machine('POST',{id:r.data.id,action:'claim'});
 assert.equal(claim.data.submission.githubProfile,'https://github.com/example-user');
 assert.equal(claim.data.submission.githubCoauthorConsent,true);
 f.sqlite.close();
});

test('大型投稿按完整题目分片写入 D1，审核时按序校验还原',async()=>{
 const f=fixture();
 const questions=Array.from({length:100},(_,i)=>({...q,question:'大型投稿第 '+i+' 题',explanation:'长解析内容'.repeat(1600)}));
 const created=await f.call('POST',base,{...form,name:'大型投稿测试',questions});
 assert.equal(created.status,201);
 const id=created.data.id;
 const parent=f.sqlite.prepare('SELECT payload,question_count FROM BankContributions WHERE id=?').get(id);
 const stored=JSON.parse(parent.payload);
 assert.equal(stored._storage.mode,'chunks');
 assert.equal(stored.questions.length,0);
 assert.equal(parent.question_count,100);
 const chunks=f.sqlite.prepare('SELECT chunk_index,question_count,payload_bytes,payload FROM BankContributionChunks WHERE contribution_id=? ORDER BY chunk_index').all(id);
 assert.ok(chunks.length>1);
 assert.ok(chunks.every((chunk,index)=>chunk.chunk_index===index&&chunk.payload_bytes<=300000&&Buffer.byteLength(chunk.payload)===chunk.payload_bytes));
 assert.equal(chunks.reduce((sum,chunk)=>sum+chunk.question_count,0),100);
 const claim=await f.machine('POST',{id,action:'claim'});
 assert.equal(claim.status,200);
 assert.equal(claim.data.submission.questions.length,100);
 assert.equal(claim.data.submission.questions[99].question,'大型投稿第 99 题');
 assert.equal(claim.data.submission.questions[0].explanation,'长解析内容'.repeat(1600));
 f.sqlite.prepare('UPDATE BankContributionChunks SET payload=? WHERE contribution_id=? AND chunk_index=0').run('[]',id);
 const corrupted=await f.machine('POST',{id,action:'claim'});
 assert.equal(corrupted.status,500);
 // 损坏分片会自动关闭并清理，防止后续投稿永久阻塞
 assert.equal(f.sqlite.prepare('SELECT status FROM BankContributions WHERE id=?').get(id).status,'closed');
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM BankContributionChunks WHERE contribution_id=?').get(id).n,0);
 f.sqlite.close();
});

test('超过 1.5 MB 自动分片；未超过时仍保持单行存储，撤回清理分片',async()=>{
 const f=fixture();
 const small=await f.call('POST',base,{...form,name:'普通投稿'});
 assert.equal(small.status,201);
 const single=f.sqlite.prepare('SELECT payload FROM BankContributions WHERE id=?').get(small.data.id);
 assert.ok(Array.isArray(JSON.parse(single.payload).questions));
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM BankContributionChunks WHERE contribution_id=?').get(small.data.id).n,0);
 const questions=Array.from({length:100},(_,i)=>({...q,question:'撤回测试第 '+i+' 题',explanation:'长解析内容'.repeat(1600)}));
 const large=await f.call('POST',base,{...form,name:'待撤回大型投稿',questions});
 assert.equal(large.status,201);
 assert.ok(f.sqlite.prepare('SELECT COUNT(*) n FROM BankContributionChunks WHERE contribution_id=?').get(large.data.id).n>1);
 assert.equal((await f.call('POST',base+'/cancel',{id:large.data.id})).status,200);
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM BankContributionChunks WHERE contribution_id=?').get(large.data.id).n,0);
 f.sqlite.close();
});
