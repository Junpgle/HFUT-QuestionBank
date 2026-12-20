// 投稿、纠错与站内反馈限流使用 Workers Rate Limiting binding，不为计数读写 D1/KV。
// 写入类用户接口共用额度，只读 GET 仅消耗 IP 额度，机器人使用独立的 IP 计数键。
import {isIP} from 'node:net';
const userPaths=new Set([
 '/api/bank-contributions','/api/bank-contributions/append','/api/bank-contributions/cancel',
 '/api/question-corrections','/api/question-corrections/cancel',
 '/api/feedback','/api/feedback/cancel'
]);
const jobPaths=new Set(['/api/bank-contribution-jobs','/api/correction-jobs','/api/feedback-jobs']);
export function contributionRateScope(path,method){
 if(method==='OPTIONS')return null;
 if(userPaths.has(path))return (method==='GET'||method==='HEAD')?'user-read':'user';
 if(jobPaths.has(path))return 'jobs';
 return null;
}
function isFeedbackPath(c){
 try{
  const raw=c?.req?.path || (c?.req?.url ? new URL(c.req.url).pathname : '');
  return raw==='/api/feedback' || raw.startsWith('/api/feedback/');
 }catch{return false;}
}
async function checkLimit(c,binding,key,customMessage=null,customCode=null){
 const feedback=isFeedbackPath(c);
 try{
  const limiter=c.env?.[binding];
  if(typeof limiter?.limit!=='function')throw Error('missing rate limit binding');
  const result=await limiter.limit({key});
  if(typeof result?.success!=='boolean')throw Error('invalid rate limit response');
  if(result.success)return null;
  c.header('Cache-Control','no-store');
  c.header('Retry-After','60');
  return c.json({
   error:customMessage||(feedback?'提交反馈过于频繁，请约 1 分钟后重试。':'题库投稿请求过于频繁，请约 1 分钟后重试。'),
   code:customCode||(feedback?'FEEDBACK_RATE_LIMITED':'CONTRIBUTION_RATE_LIMITED'),
   retryAfter:60
  },429);
 }catch{
  // 限流服务异常时仅暂停对应接口；避免静默放行，其他业务不受影响。
  c.header('Cache-Control','no-store');
  c.header('Retry-After','60');
  return c.json({
   error:feedback?'反馈服务暂不可用，请稍后重试。':'题库投稿服务暂不可用，请稍后重试。',
   code:feedback?'FEEDBACK_RATE_LIMIT_UNAVAILABLE':'CONTRIBUTION_RATE_LIMIT_UNAVAILABLE',
   retryAfter:60
  },503);
 }
}
export async function checkIpRateLimit(c,binding,keyPrefix,message,code,{optional=true}={}){
 const limiter=c.env?.[binding];
 if(optional&&typeof limiter?.limit!=='function')return null;
 const ip=String(c.req.header('CF-Connecting-IP')||'').trim();
 const key=keyPrefix+':'+(isIP(ip)?ip.toLowerCase():'unknown');
 return checkLimit(c,binding,key,message,code);
}
export async function checkContributionIp(c,scope){
 if(!scope)return null;
 // 只信任 Cloudflare 在边缘提供的 CF-Connecting-IP，不信任 X-Forwarded-For。
 // 本地开发或缺失来源时使用共享兜底桶，不无限制放行。
 const ip=String(c.req.header('CF-Connecting-IP')||'').trim();
 return checkLimit(c,'QBANK_CONTRIBUTION_IP_LIMIT','qbank:'+scope+':'+(isIP(ip)?ip.toLowerCase():'unknown'));
}
export async function checkContributionUser(c,scope,userId){
 if(scope!=='user')return null;
 if(!Number.isSafeInteger(userId)||userId<=0){
  c.header('Cache-Control','no-store');
  return c.json({error:'登录状态无效，请重新登录'},401);
 }
 return checkLimit(c,'QBANK_CONTRIBUTION_USER_LIMIT','qbank:user:'+userId);
}
