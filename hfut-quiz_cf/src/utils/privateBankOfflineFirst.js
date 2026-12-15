// A valid signed local lease is sufficient to open a private bank.
// Online renewal is a separate operation, started only after the caller marks the UI ready.
export async function loadPrivateBankOfflineFirst({
  worker,userId,bankId,expectedVersion,getOnlineSession,
  isCurrent=()=>true,onOfflineMiss=()=>{},onOnlineCiphertext=()=>{}
}){
  const checkCurrent=()=>{if(!isCurrent())throw new Error('题库加载已取消');};
  checkCurrent();
  let offlineError;
  try{
    const offline=await worker.loadOffline(userId);
    if(!offline?.summary?.questionCount)throw new Error('本机离线题库为空');
    if(Number(expectedVersion)>0&&Number(offline.summary.version)!==Number(expectedVersion)){
      throw new Error('本机离线题库版本已过期，需要联网更新');
    }
    checkCurrent();
    return {summary:offline.summary,bankMetadata:offline.bank,offlineLeaseExpiresAt:offline.leaseExpiresAt,usedOffline:true,offlineStatus:null};
  }catch(error){offlineError=error;}
  checkCurrent();
  onOfflineMiss(offlineError);
  try{
    const session=await worker.createReadSession(userId);
    checkCurrent();
    const response=await getOnlineSession(bankId,{
      sessionId:session.sessionId,
      clientPublicKey:session.clientPublicKey,
      ...(session.deviceId?{deviceId:session.deviceId}:{})
    });
    checkCurrent();
    if(!response){const error=new Error('登录状态已失效，请联网重新登录后再访问私有题库');error.status=401;throw error;}
    onOnlineCiphertext();
    const summary=await worker.load(response);
    checkCurrent();
    if(!summary?.questionCount)throw new Error('题库内容为空');
    const offlineStatus=await worker.getOfflineStatus();
    checkCurrent();
    return {summary,bankMetadata:response.bank,offlineLeaseExpiresAt:null,usedOffline:false,offlineStatus};
  }catch(error){
    if(isCurrent()&&[403,404].includes(Number(error?.status)))await worker.clearOffline(userId).catch(()=>{});
    throw error;
  }
}
