import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {contributionRateScope,checkContributionIp,checkContributionUser} from './contribution-rate-limit.js';
const endpoints=['/api/bank-contributions','/api/bank-contributions/append','/api/bank-contributions/cancel'];
const jobs='/api/bank-contribution-jobs';
const clock=()=>0;
function limiter(max,now=clock){
 const counts=new Map();
 return {calls:[],async limit({key}){
  this.calls.push(key);
  const epoch=Math.floor(now()/60000),k=epoch+':'+key,n=(counts.get(k)||0)+1;
  counts.set(k,n);return {success:n<=max};
 }};
}
function context(env,ip='192.0.2.1',forwarded='198.51.100.1'){
 const headers=new Map();
 return {env,headers,req:{header:name=>name==='CF-Connecting-IP'?ip:name==='X-Forwarded-For'?forwarded:undefined},header:(k,v)=>headers.set(k,v),json:(body,status)=>({body,status})};
}
test('仅限投稿、纠错、撤回、历史和机器接口，预检与其他业务不消耗配额',()=>{
 for(const path of [...endpoints,'/api/question-corrections','/api/question-corrections/cancel','/api/feedback','/api/feedback/cancel']){
  assert.equal(contributionRateScope(path,'POST'),'user');
  assert.equal(contributionRateScope(path,'GET'),'user-read');
 }
 for(const jobPath of [jobs,'/api/correction-jobs','/api/feedback-jobs']){
  assert.equal(contributionRateScope(jobPath,'POST'),'jobs');
  assert.equal(contributionRateScope(jobPath,'GET'),'jobs');
 }
 for(const path of [...endpoints,jobs,'/api/question-corrections','/api/correction-jobs'])assert.equal(contributionRateScope(path,'OPTIONS'),null);
 for(const path of ['/api/login','/api/learning/exchange','/api/site-metrics','/api/bank-contributions-other'])assert.equal(contributionRateScope(path,'POST'),null);
});
test('IP 层共享三种投稿路径配额，忽略伪造转发头；机器人独立',async()=>{
 let time=0;
 const ip=limiter(20,()=>time),env={QBANK_CONTRIBUTION_IP_LIMIT:ip};
 const c=context(env);
 for(let i=0;i<20;i++)assert.equal(await checkContributionIp(c,contributionRateScope(endpoints[i%3],'POST')),null);
 const denied=await checkContributionIp(context(env,'192.0.2.1','203.0.113.3'),'user');
 assert.equal(denied.status,429);assert.equal(denied.body.code,'CONTRIBUTION_RATE_LIMITED');
 assert.equal(await checkContributionIp(context(env,'192.0.2.2'),'user'),null);
 assert.equal(await checkContributionIp(c,'jobs'),null);
 time=60000;assert.equal(await checkContributionIp(c,'user'),null);
 assert.equal(await checkContributionIp(c,null),null);
 assert.ok(ip.calls.every(k=>!k.includes('203.0.113.3')));
});
test('签名验证后的用户 ID 共用 5 次额度，与 IP、机器人无关',async()=>{
 const user=limiter(5),env={QBANK_CONTRIBUTION_USER_LIMIT:user};
 const c=context(env);
 for(let i=0;i<5;i++)assert.equal(await checkContributionUser(c,'user',42),null);
 const denied=await checkContributionUser(context(env,'192.0.2.9'),'user',42);
 assert.equal(denied.status,429);assert.equal(denied.body.retryAfter,60);
 assert.equal(await checkContributionUser(c,'user',43),null);
 assert.equal(await checkContributionUser(c,'jobs',42),null);
 assert.equal((await checkContributionUser(c,'user',0)).status,401);
 assert.equal(user.calls.length,7);
});
test('缺少 IP 使用共享桶；超限和绑定异常返回不可缓存的重试提示',async()=>{
 const ip=limiter(1),c=context({QBANK_CONTRIBUTION_IP_LIMIT:ip},'');
 assert.equal(await checkContributionIp(c,'user'),null);
 const denied=await checkContributionIp(c,'user');assert.equal(denied.status,429);
 assert.equal(c.headers.get('Retry-After'),'60');assert.equal(c.headers.get('Cache-Control'),'no-store');
 assert.deepEqual(ip.calls,['qbank:user:unknown','qbank:user:unknown']);
 const broken=context({});
 assert.equal((await checkContributionIp(broken,'user')).status,503);
 assert.equal((await checkContributionUser(broken,'user',1)).status,503);
 const bad=context({QBANK_CONTRIBUTION_IP_LIMIT:{limit:async()=>{throw Error('unavailable');}}});
 assert.equal((await checkContributionIp(bad,'user')).status,503);
 assert.equal(await checkContributionIp(bad,null),null);
});
test('站内反馈与反馈机器人接口纳入限流并返回反馈提示',async()=>{
 for(const path of ['/api/feedback','/api/feedback/cancel'])assert.equal(contributionRateScope(path,'POST'),'user');
 assert.equal(contributionRateScope('/api/feedback-jobs','GET'),'jobs');
 assert.equal(contributionRateScope('/api/feedback-jobs','POST'),'jobs');
 assert.equal(contributionRateScope('/api/feedback','OPTIONS'),null);
 const ip=limiter(0),c={...context({QBANK_CONTRIBUTION_IP_LIMIT:ip}),req:{path:'/api/feedback',url:'http://test/api/feedback',header:name=>name==='CF-Connecting-IP'?'192.0.2.1':undefined}};
 const denied=await checkContributionIp(c,'user');
 assert.equal(denied.status,429);
 assert.equal(denied.body.code,'FEEDBACK_RATE_LIMITED');
});

test('生产限流绑定与中间件执行顺序：IP 在 JWT 前，用户在 D1 前',()=>{
 const config=readFileSync(new URL('../wrangler.toml',import.meta.url),'utf8');
 assert.match(config,/name = "QBANK_CONTRIBUTION_IP_LIMIT"[\s\S]*?limit = 20[\s\S]*?period = 60/);
 assert.match(config,/name = "QBANK_CONTRIBUTION_USER_LIMIT"[\s\S]*?limit = 5[\s\S]*?period = 60/);
 const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
 const ip=source.indexOf('await checkContributionIp(c,rateScope)');
 const jwt=source.indexOf('await verify(token, jwtSecret');
 const user=source.indexOf('await checkContributionUser(c,rateScope,payload.id)');
 const db=source.indexOf("SELECT token_version FROM Users");
 assert.ok(ip>=0&&ip<jwt&&jwt<user&&user<db);
});
