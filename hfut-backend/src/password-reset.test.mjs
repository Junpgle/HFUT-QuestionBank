import test from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { registerPasswordResetRoutes, passwordResetInternals } from './password-reset.js';

function setup({deliver=async()=>({data:{id:'unit-mail'}})}={}) {
  const users=[
    {id:1,email:'member@example.test',email_verified:1,password_hash:'old-hash',token_version:0},
    {id:2,email:'pending@example.test',email_verified:0,password_hash:'old-hash',token_version:0}
  ];
  const ipRate=new Map(),resets=new Map(),messages=[],consents=new Set([1,2]);
  let invalidations=0;
  users[1].verification_code='123456';users[1].code_expires_at=Date.now()+600000;
  const db={
    prepare(sql) {
      const normalized=sql.replace(/\s+/g,' ').trim();
      return { bind(...args) {
        async function first(){
          if(normalized.startsWith('SELECT requests FROM PasswordResetIpRate'))return ipRate.get(args[0])||null;
          if(normalized.startsWith('SELECT last_sent_at,window_start,window_count FROM PasswordResetRequests'))return resets.get(args[0])||null;
          if(normalized.startsWith('UPDATE PasswordResetRequests SET attempts=attempts+1')){
            const [id,now,max]=args,row=resets.get(id);
            if(!row||row.expires_at<=now||row.attempts>=max)return null;
            row.attempts++;
            return {code_hash:row.code_hash,expires_at:row.expires_at,attempts:row.attempts};
          }
          throw Error('unexpected first: '+normalized);
        }
        async function all(){
          if(normalized.startsWith('SELECT id,email,email_verified FROM Users')||normalized.startsWith('SELECT id,email_verified FROM Users')){
            return {results:users.filter(u=>u.email.toLowerCase()===args[0].toLowerCase()).map(u=>({id:u.id,email:u.email,email_verified:u.email_verified})).slice(0,2)};
          }
          throw Error('unexpected all: '+normalized);
        }
        async function run(){
          if(normalized.startsWith('INSERT INTO PasswordResetIpRate')){
            const [key,start]=args,row=ipRate.get(key);
            if(row&&row.window_start===start)row.requests++;
            else ipRate.set(key,{window_start:start,requests:1});
            return {meta:{changes:1}};
          }
          if(normalized.startsWith('INSERT INTO PasswordResetRequests')){
            const [id,code_hash,expires_at,last_sent_at,window_start,cutoff,max]=args;
            const old=resets.get(id);
            if(old&&(old.last_sent_at>cutoff||old.window_start>window_start||(old.window_start===window_start&&old.window_count>=max)))return {meta:{changes:0}};
            const window_count=old?.window_start===window_start?old.window_count+1:1;
            resets.set(id,{code_hash,expires_at,last_sent_at,window_start,window_count,attempts:0});
            return {meta:{changes:1}};
          }
          if(normalized.startsWith('UPDATE PasswordResetRequests SET attempts')){
            const [id,hash,max]=args,row=resets.get(id);
            if(row&&row.code_hash===hash&&row.attempts<max){row.attempts++;return {meta:{changes:1}};}
            return {meta:{changes:0}};
          }
          if(normalized.startsWith('UPDATE PasswordResetRequests SET expires_at=0')){
            const [id,hash]=args,row=resets.get(id);
            if(row?.code_hash!==hash)return {meta:{changes:0}};
            Object.assign(row,{expires_at:0,last_sent_at:0,window_count:Math.max(0,row.window_count-1)});
            return {meta:{changes:1}};
          }
          if(normalized.startsWith('DELETE FROM AccountConsents')){
            const [id,uid,email,resetId,expected,now,limit]=args;
            const row=resets.get(resetId),user=users.find(u=>u.id===uid&&u.email.toLowerCase()===email.toLowerCase());
            const valid=id===uid&&uid===resetId&&user&&Number(user.email_verified||0)===0&&row?.code_hash===expected&&row.expires_at>now&&row.attempts<=limit;
            return {meta:{changes:valid&&consents.delete(id)?1:0}};
          }
          if(normalized.startsWith('UPDATE Users SET password_hash')){
            const [newHash,id,email,resetId,expected,now,limit]=args;
            const row=resets.get(resetId),user=users.find(u=>u.id===id);
            if(user&&user.email.toLowerCase()===email.toLowerCase()&&row&&id===resetId&&row.code_hash===expected&&row.expires_at>now&&row.attempts<=limit){
              Object.assign(user,{password_hash:newHash,email_verified:1,verification_code:null,code_expires_at:null});user.token_version++;
              return {meta:{changes:1}};
            }
            return {meta:{changes:0}};
          }
          if(normalized.startsWith('DELETE FROM PasswordResetRequests')){
            const [id,hash]=args;
            if(resets.get(id)?.code_hash===hash)resets.delete(id);
            return {meta:{changes:1}};
          }
          throw Error('unexpected run: '+normalized);
        }
        return {first,all,run};
      }};
    },
    async batch(statements){const out=[];for(const stmt of statements)out.push(await stmt.run());return out;}
  };
  const app=new Hono();
  registerPasswordResetRoutes(app,{sendMail:async mail=>{messages.push(mail);return deliver(mail);},invalidateRegisteredCount:()=>invalidations++});
  async function call(path,data,ip='203.0.113.10'){
    const res=await app.request('http://test/api/password-reset/'+path,{
      method:'POST',headers:{'Content-Type':'application/json','cf-connecting-ip':ip},
      body:JSON.stringify(data)
    },{DB:db,JWT_SECRET:'unit-test-secret',RESEND_FROM_EMAIL:'noreply@example.test'});
    return {status:res.status,data:await res.json()};
  }
  const mailedCode=()=>{
    const match=messages.at(-1)?.html.match(/letter-spacing:6px;font-weight:bold">(\d{6})/);
    assert.ok(match,'test mail should contain a one-time code');return match[1];
  };
  return {call,messages,users,resets,ipRate,mailedCode,consents,invalidations:()=>invalidations};
}
test('validator rejects weak passwords, non-six-digit codes and malformed email',()=>{
  const x=passwordResetInternals;
  assert.equal(x.validPassword('weak'),false);
  assert.equal(x.validPassword('correct password 2026'),true);
  assert.equal(x.validCode('123456'),true);
  assert.equal(x.validCode('12345a'),false);
  assert.equal(x.validEmail('real@example.com'),true);
  assert.equal(x.validEmail('not-an-email'),false);
});
test('request is generic; both pending and verified accounts receive one email per cooldown',async()=>{
  const f=setup();
  const unknown=await f.call('request',{email:'unknown@example.test'});
  const unverified=await f.call('request',{email:'pending@example.test'});
  const known=await f.call('request',{email:'member@example.test'});
  const repeat=await f.call('request',{email:'member@example.test'});
  assert.equal(unknown.status,200);
  assert.equal(unknown.data.message,known.data.message);
  assert.equal(unverified.data.message,known.data.message);
  assert.equal(repeat.data.message,known.data.message);
  assert.equal(f.messages.length,2);
  assert.equal(f.messages[0].to,'pending@example.test');
  assert.equal(f.messages[1].to,'member@example.test');
  assert.ok(!JSON.stringify(f.resets.get(1)).includes(f.mailedCode()),'code must be HMAC hashed');
});
test('bad reset code is rejected; valid one changes password once and revokes prior JWT versions',async()=>{
  const f=setup();
  await f.call('request',{email:'member@example.test'});
  const code=f.mailedCode();
  const bad=await f.call('confirm',{email:'member@example.test',code:'111111'===code?'222222':'111111',newPassword:'new-secure-password'});
  assert.equal(bad.status,400);
  assert.equal(f.resets.get(1).attempts,1);
  const ok=await f.call('confirm',{email:'member@example.test',code,newPassword:'new-secure-password'});
  assert.equal(ok.status,200);
  assert.equal(ok.data.success,true);
  assert.equal(f.users[0].token_version,1);
  assert.equal(f.consents.has(1),true);
  assert.equal(f.invalidations(),0);
  assert.notEqual(f.users[0].password_hash,'new-secure-password');
  assert.equal(f.resets.has(1),false);
  const replay=await f.call('confirm',{email:'member@example.test',code,newPassword:'another-password'});
  assert.equal(replay.status,400,'reset code is single use');
});
test('at most five failed code attempts; cannot brute force a 6 digit code',async()=>{
  const f=setup();
  await f.call('request',{email:'member@example.test'});
  const real=f.mailedCode();
  let bad='000000';if(bad===real)bad='000001';
  for(let i=0;i<4;i++)assert.equal((await f.call('confirm',{email:'member@example.test',code:bad,newPassword:'new-secure-password'})).status,400);
  const fifthWrong=await f.call('confirm',{email:'member@example.test',code:bad,newPassword:'new-secure-password'});
  assert.equal(fifthWrong.status,400);
  const locked=await f.call('confirm',{email:'member@example.test',code:real,newPassword:'new-secure-password'});
  assert.equal(locked.status,400);
  assert.equal(f.users[0].token_version,0);
});
test('request throttles unknown email enumeration by hashed originating IP',async()=>{
  const f=setup();
  for(let i=0;i<12;i++)assert.equal((await f.call('request',{email:'absent'+i+'@example.test'})).status,200);
  assert.equal(f.ipRate.size,1);
  assert.equal(f.messages.length,0);
  assert.ok(!Array.from(f.ipRate.keys())[0].includes('203.0.113.10'));
});

test('pending account can recover with proof, clears registration code and requires fresh consent',async()=>{
  const f=setup();
  await f.call('request',{email:'PENDING@example.test'});
  const code=f.mailedCode();
  const wrong=code==='123456'?'654321':'123456';
  assert.equal((await f.call('confirm',{email:'pending@example.test',code:wrong,newPassword:'new-secure-password'})).status,400);
  assert.equal(f.users[1].email_verified,0);
  assert.equal(f.consents.has(2),true);
  assert.equal((await f.call('confirm',{email:'pending@example.test',code,newPassword:'new-secure-password'})).status,200);
  assert.equal(f.users[1].email_verified,1);
  assert.equal(f.users[1].verification_code,null);
  assert.equal(f.users[1].code_expires_at,null);
  assert.equal(f.users[1].token_version,1);
  assert.equal(f.consents.has(2),false);
  assert.equal(f.invalidations(),1);
  assert.equal(f.resets.has(2),false);
});
test('provider rejection or exception releases account quota but preserves generic response and IP limit',async()=>{
  let n=0;
  const f=setup({deliver:async()=>{n++;if(n===1)return {error:{name:'validation_error'}};if(n===2)throw Error('transport error');return {data:{id:'sent'}};}});
  const unknown=await f.call('request',{email:'unknown@example.test'});
  for(let i=0;i<2;i++){
    const reply=await f.call('request',{email:'pending@example.test'});
    assert.deepEqual(reply,unknown);
    assert.equal(f.resets.get(2).window_count,0);
    assert.equal(f.resets.get(2).expires_at,0);
  }
  await f.call('request',{email:'pending@example.test'});
  assert.equal(f.messages.length,3);
  assert.equal(f.resets.get(2).window_count,1);
  assert.equal([...f.ipRate.values()][0].requests,4);
  assert.equal((await f.call('confirm',{email:'pending@example.test',code:f.mailedCode(),newPassword:'new-secure-password'})).status,200);
});
test('ambiguous duplicate email does not send a code or recover either account',async()=>{
  const f=setup();
  f.users.push({id:3,email:'MEMBER@example.test',email_verified:0});
  const reply=await f.call('request',{email:'member@example.test'});
  assert.equal(reply.status,200);
  assert.equal(f.messages.length,0);
  assert.equal((await f.call('confirm',{email:'member@example.test',code:'123456',newPassword:'new-secure-password'})).status,400);
});
