export function createTimedRequestCache(ttlMs,now=()=>Date.now()){
  if(!Number.isFinite(ttlMs)||ttlMs<0)throw new TypeError('ttlMs must be a non-negative number');
  const entries=new Map(),pending=new Map(),versions=new Map();
  const versionFor=key=>versions.get(key)||0;
  const invalidateKey=key=>{
    versions.set(key,versionFor(key)+1);
    entries.delete(key);
    pending.delete(key);
  };
  return {
    get(key,loader,{force=false}={}){
      const entry=entries.get(key),currentTime=now();
      if(!force&&entry&&currentTime>=entry.fetchedAt&&currentTime-entry.fetchedAt<ttlMs)return Promise.resolve(entry.value);
      if(pending.has(key))return pending.get(key);
      const version=versionFor(key);
      const promise=Promise.resolve().then(loader).then(value=>{
        if(versionFor(key)===version)entries.set(key,{value,fetchedAt:now()});
        return value;
      }).finally(()=>{
        if(pending.get(key)===promise)pending.delete(key);
      });
      pending.set(key,promise);
      return promise;
    },
    invalidate(key){
      if(arguments.length){
        invalidateKey(key);
        return;
      }
      for(const existing of new Set([...entries.keys(),...pending.keys(),...versions.keys()]))invalidateKey(existing);
    }
  };
}
