// 只唤醒固定 main 工作流，不发送内容、用户 ID 或其他凭据。
const WORKFLOW_BASE='https://api.github.com/repos/Junpgle/HFUT-QuestionBank/actions/workflows/';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const header=(r,name)=>r.headers?.get?.(name)??null;
function classify(r){
 const status=r.status,retryAfter=header(r,'retry-after');
 if(status>=300&&status<400)return {reason:'redirect_rejected',retryable:false};
 if(status===429||(status===403&&(retryAfter!==null||header(r,'x-ratelimit-remaining')==='0')))return {reason:'rate_limited',retryable:true,retryAfter,reset:header(r,'x-ratelimit-reset')};
 if(status===401)return {reason:'invalid_credentials',retryable:false};
 if(status===403)return {reason:'forbidden',retryable:false};
 if(status===404)return {reason:'workflow_or_access_not_found',retryable:false};
 if(status===408||status>=500)return {reason:'upstream_unavailable',retryable:true};
 return {reason:'request_rejected',retryable:false};
}
function retryDelay(failure,attempt,now){
 const fallback=Math.min(500*2**(attempt-1),3000);
 if(failure.retryAfter!=null){
  const numeric=Number(failure.retryAfter);
  const delay=Number.isFinite(numeric)?numeric*1000:Date.parse(failure.retryAfter)-now;
  return Number.isFinite(delay)?Math.max(fallback,delay):Infinity;
 }
 if(failure.reset&&Number.isFinite(Number(failure.reset)))return Math.max(fallback,Number(failure.reset)*1000-now);
 // 未给出重试时间的限流由独立定时补偿接管。
 return failure.reason==='rate_limited'?Infinity:fallback;
}
export async function dispatchWorkflow(env,workflowFile,logTag,fetcher=(url,options)=>globalThis.fetch(url,options),{sleep=pause,now=Date.now,logger=console}={}){
 const endpoint=WORKFLOW_BASE+workflowFile+'/dispatches';
 const token=env?.QBANK_CONTRIBUTION_DISPATCH_TOKEN;
 // 仅记录受控枚举、次数、HTTP 状态，不记录响应正文、异常原文、请求头、提交内容或密钥。
 const log=(reason,attempt,status=null,details={})=>logger.warn('['+logTag+'] workflow dispatch',{reason,attempt,status,...details});
 if(typeof token!=='string'||!token.trim()){log('missing_token',0);return 'manual';}
 const deadline=now()+12000;
 for(let attempt=1;attempt<=5;attempt++){
  const remaining=deadline-now();
  if(remaining<=0)break;
  let failure,status=null,details={};
  try{
   const r=await fetcher(endpoint,{
    // Older Workers reject redirect:'error' before sending any request. Never follow a redirect carrying the PAT.
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(Math.max(1,Math.min(5000,Math.floor(remaining)))),
    headers:{Authorization:'Bearer '+token.trim(),Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Qbank-contribution-dispatch'},
    body:JSON.stringify({ref:'main'})
   });
   if(r.ok)return 'requested';
   status=r.status;failure=classify(r);
  }catch(error){
   const errorName=typeof error?.name==='string'&&/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(error.name)?error.name:'Error';
   const causeCode=typeof error?.cause?.code==='string'&&/^[A-Z0-9_]{1,32}$/.test(error.cause.code)?error.cause.code:null;
   failure={reason:errorName==='TimeoutError'||errorName==='AbortError'?'timeout':'network_error',retryable:true};
   details={errorName,...(causeCode?{causeCode}:{})};
  }
  log(failure.reason,attempt,status,details);
  if(!failure.retryable||attempt===5)break;
  const delay=retryDelay(failure,attempt,now());
  if(!Number.isFinite(delay)||delay>3000||now()+delay>=deadline)break;
  await sleep(delay);
 }
 // D1 已持久化；通知失败不撤销提交。独立定时工作流负责恢复积压。
 return 'manual';
}
export function dispatchBankContribution(env,fetcher,options){
 return dispatchWorkflow(env,'bank-contributions.yml','bank-contributions',fetcher,options);
}
export function dispatchSiteFeedback(env,fetcher,options){
 return dispatchWorkflow(env,'site-feedback.yml','site-feedback',fetcher,options);
}
