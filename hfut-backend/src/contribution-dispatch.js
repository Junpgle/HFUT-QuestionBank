// 仅唤醒固定 main 工作流；投稿内容、用户 ID 和其他凭据不发给 GitHub。
const endpoint='https://api.github.com/repos/Junpgle/HFUT-QuestionBank/actions/workflows/bank-contributions.yml/dispatches';
export async function dispatchBankContribution(env,fetcher=fetch){
 const token=env?.QBANK_CONTRIBUTION_DISPATCH_TOKEN;
 if(typeof token!=='string'||!token.trim())return 'manual';
 try{
  const r=await fetcher(endpoint,{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
   headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Qbank-contribution-dispatch'},
   body:JSON.stringify({ref:'main'})
  });
  if(r.ok)return 'requested';
  console.warn('[bank-contributions] workflow dispatch rejected:',r.status);
 }catch{
  console.warn('[bank-contributions] workflow dispatch unavailable');
 }
 // D1 已持久化成功；不要把通知失败伪装成投稿失败，否则用户可能重复提交。
 return 'manual';
}
