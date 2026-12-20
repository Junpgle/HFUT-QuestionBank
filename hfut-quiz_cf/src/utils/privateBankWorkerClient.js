const ERROR_TEXT='私有题库运行环境已关闭，请重新打开题库';

export function createPrivateBankWorker(bankId){
  if(typeof Worker==='undefined')throw new Error('当前浏览器不支持独立私有题库运行环境');
  const worker=new Worker(new URL('./privateBank.worker.js',import.meta.url),{type:'module',name:'qbank-private-bank'});
  let sequence=0,disposed=false;
  const pending=new Map();
  const rejectPending=error=>{for(const item of pending.values())item.reject(error);pending.clear();};
  worker.addEventListener('message',event=>{
    const message=event.data||{},item=pending.get(message.id);
    if(!item)return;
    pending.delete(message.id);
    if(message.success)item.resolve(message.data);
    else item.reject(new Error(message.error||'私有题库处理失败'));
  });
  worker.addEventListener('error',event=>rejectPending(new Error(event.message||'私有题库运行环境异常')));
  worker.addEventListener('messageerror',()=>rejectPending(new Error('私有题库数据无法安全传递')));
  const call=(type,payload={})=>{
    if(disposed)return Promise.reject(new Error(ERROR_TEXT));
    const id=++sequence;
    return new Promise((resolve,reject)=>{
      pending.set(id,{resolve,reject});
      try{worker.postMessage({id,type,bankId,payload});}
      catch(error){pending.delete(id);reject(error);}
    });
  };
  return Object.freeze({
    bankId,
    createReadSession:userId=>call('createReadSession',{userId}),
    load:response=>call('load',{response}),
    loadOffline:userId=>call('loadOffline',{userId}),
    getOfflineStatus:()=>call('offlineStatus'),
    getOfflineDeviceInfo:userId=>call('offlineDeviceInfo',{userId}),
    refreshOfflineLease:options=>call('refreshOfflineLease',options),
    clearOffline:userId=>call('clearOffline',{userId}),
    getSummary:()=>call('summary'),
    matchTrialFingerprints:fingerprints=>call('matchTrialFingerprints',{fingerprints}),
    matchQuestionIds:questions=>call('matchQuestionIds',{questions}),
    matchSharedQuestions:questions=>call('matchSharedQuestions',{questions}),
    matchQuestions:questions=>call('matchQuestions',{questions}),
    getQuestion:questionId=>call('getQuestion',{questionId}),
    similarGroups:()=>call('similarGroups'),
    similarGroup:questionId=>call('similarGroup',{questionId}),
    selectQuiz:options=>call('selectQuiz',options),
    selectByIds:(ids,options={})=>call('selectByIds',{ids,...options}),
    search:options=>call('search',options),
    related:options=>call('related',options),
    browse:options=>call('browse',options),
    eligibleLearning:options=>call('eligibleLearning',options),
    dispose(){
      if(disposed)return;
      disposed=true;
      rejectPending(new Error(ERROR_TEXT));
      try{worker.postMessage({id:0,type:'dispose',bankId,payload:{}});}catch{ /* ignore */ }
      worker.terminate();
    }
  });
}
