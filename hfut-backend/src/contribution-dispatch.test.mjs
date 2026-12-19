import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchBankContribution,dispatchSiteFeedback} from './contribution-dispatch.js';
const env={QBANK_CONTRIBUTION_DISPATCH_TOKEN:'test-token'};
function harness(){
 let time=100000;const logs=[],delays=[];
 return {logs,delays,options:{now:()=>time,sleep:async ms=>{delays.push(ms);time+=ms;},logger:{warn:(...args)=>logs.push(args)}},advance:ms=>{time+=ms;}};
}
const response=(status,headers={})=>({ok:status>=200&&status<300,status,headers:new Headers(headers)});
test('只请求固定仓库的 main 工作流，不传递投稿或用户信息',async()=>{
 const h=harness();
 const result=await dispatchBankContribution(env,async(url,options)=>{
  assert.equal(url,'https://api.github.com/repos/Junpgle/HFUT-QuestionBank/actions/workflows/bank-contributions.yml/dispatches');
  assert.equal(options.method,'POST');assert.equal(options.redirect,'manual');assert.equal(options.headers.Authorization,'Bearer test-token');
  assert.deepEqual(JSON.parse(options.body),{ref:'main'});return response(204);
 },h.options);
 assert.equal(result,'requested');assert.equal(h.logs.length,0);
});
test('未配置、401、普通403、404等永久性错误不重试，日志不泄露密钥',async()=>{
 const h=harness();
 assert.equal(await dispatchBankContribution({},()=>assert.fail(),h.options),'manual');
 assert.equal(h.logs[0][1].reason,'missing_token');
 for(const [status,reason] of [[301,'redirect_rejected'],[302,'redirect_rejected'],[303,'redirect_rejected'],[307,'redirect_rejected'],[308,'redirect_rejected'],[401,'invalid_credentials'],[403,'forbidden'],[404,'workflow_or_access_not_found'],[422,'request_rejected']]){
  let calls=0;
  assert.equal(await dispatchBankContribution(env,async()=>{calls++;return response(status);},h.options),'manual');
  assert.equal(calls,1);assert.equal(h.logs.at(-1)[1].reason,reason);
 }
 assert.equal(h.delays.length,0);assert.ok(!JSON.stringify(h.logs).includes(env.QBANK_CONTRIBUTION_DISPATCH_TOKEN));
});
test('网络异常与5xx有限重试，恢复后返回已请求',async()=>{
 const h=harness();let calls=0;
 const result=await dispatchBankContribution(env,async()=>{
  calls++;if(calls===1)throw Error('private details');return response(calls===2?503:204);
 },h.options);
 assert.equal(result,'requested');assert.equal(calls,3);assert.deepEqual(h.delays,[500,1000]);
 assert.deepEqual(h.logs.map(x=>x[1].reason),['network_error','upstream_unavailable']);
 assert.ok(!JSON.stringify(h.logs).includes('private details'));
});
test('持续失败最多5次并按退避重试；诊断只记录安全错误码',async()=>{
 const h=harness();let calls=0;
 assert.equal(await dispatchBankContribution(env,async()=>{
  calls++;
  throw Object.assign(new TypeError('private details'),{cause:{code:'ECONNRESET',message:'private cause'}});
 },h.options),'manual');
 assert.equal(calls,5);
 assert.deepEqual(h.delays,[500,1000,2000,3000]);
 assert.ok(h.logs.every(x=>x[1].reason==='network_error'));
 assert.equal(h.logs[0][1].errorName,'TypeError');
 assert.equal(h.logs[0][1].causeCode,'ECONNRESET');
 assert.ok(!JSON.stringify(h.logs).includes('private details'));
 assert.ok(!JSON.stringify(h.logs).includes('private cause'));

 const t=harness();calls=0;
 assert.equal(await dispatchBankContribution(env,async()=>{calls++;t.advance(5000);throw Object.assign(Error('timeout'),{name:'TimeoutError'});},t.options),'manual');
 assert.ok(calls<=3);assert.ok(t.logs.every(x=>x[1].reason==='timeout'));
});
test('遵守 Retry-After，长限流或未给出等待时间时交给定时补偿',async()=>{
 const h=harness();let calls=0;
 assert.equal(await dispatchBankContribution(env,async()=>response(++calls===1?429:204,{'retry-after':'1'}),h.options),'requested');
 assert.deepEqual(h.delays,[1000]);
 for(const [status,headers] of [[429,{'retry-after':'60'}],[429,{}],[403,{'x-ratelimit-remaining':'0','x-ratelimit-reset':'200'}]]){
  const t=harness();let n=0;
  assert.equal(await dispatchBankContribution(env,async()=>{n++;return response(status,headers);},t.options),'manual');
  assert.equal(n,1);assert.equal(t.delays.length,0);assert.equal(t.logs[0][1].reason,'rate_limited');
 }
});

test('默认 fetch 路径正确绑定全局对象，禁止自动跳转',async()=>{
 const original=globalThis.fetch;const h=harness();let calls=0;
 try{
  globalThis.fetch=async function(url,options){assert.equal(this,globalThis);assert.equal(options.redirect,'manual');calls++;return response(307,{location:'https://example.invalid/'});};
  assert.equal(await dispatchBankContribution(env,undefined,h.options),'manual');
  assert.equal(calls,1);assert.equal(h.logs[0][1].reason,'redirect_rejected');
 }finally{globalThis.fetch=original;}
});

test('dispatchSiteFeedback 请求 site-feedback.yml main 工作流',async()=>{
 const h=harness();
 const result=await dispatchSiteFeedback(env,async(url,options)=>{
  assert.equal(url,'https://api.github.com/repos/Junpgle/HFUT-QuestionBank/actions/workflows/site-feedback.yml/dispatches');
  assert.equal(options.method,'POST');
  assert.deepEqual(JSON.parse(options.body),{ref:'main'});
  return response(204);
 },h.options);
 assert.equal(result,'requested');
});
