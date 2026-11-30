// 每次重新读取持久化队列，避免关闭/拒绝一份之后遗留其他待处理投稿。
export async function drainBankContributionQueue({list,processJob,deadline=Date.now()+12*60*1000,now=Date.now}){
 while(now()<deadline){
  const {items}=await list();
  if(!Array.isArray(items))throw Error('Invalid contribution queue');
  // 兼容旧队列中多条活动记录；任一 PR 尚待审核即不创建新 PR。
  let active=false;
  for(const job of items.filter(x=>x.status!=='pending')){
   if(await processJob(job))active=true;
  }
  if(active)return 'review';
  const next=items.find(x=>x.status==='pending');
  if(!next)return 'empty';
  if(await processJob(next))return 'review';
  // 自动拒绝、关闭或采纳后继续读取；不会依赖下一次定时触发。
 }
 throw Error('Contribution queue time budget exceeded; use manual dispatch to resume');
}
