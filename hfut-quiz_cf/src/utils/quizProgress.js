// 只投影本轮筛选所需的集合，不修改日志或推断掌握度。
export async function quizProgress(read, pending, timeout=2500){
  let timer, mapping;
  try{
    if(pending)mapping=await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(resolve,timeout);})]);
  }catch{
    // 断网或授权过期时沿用当前设备已有进度。
  }finally{clearTimeout(timer);}
  const {brushedIds,memorizedIds,aliases,pairs}=read();
  const links=pairs.length?pairs:mapping?.pairs||[];
  function project(ids){
    const result=new Set(ids);
    for(const {fromId,toId} of aliases||[])if(result.has(fromId))result.add(toId);
    for(const {publicId,privateId} of links){
      if(result.has(publicId)||result.has(privateId)){
        result.add(publicId);
        result.add(privateId);
      }
    }
    return result;
  }
  return {brushedIds:project(brushedIds),memorizedIds:project(memorizedIds),incomplete:!!pending&&!links.length};
}
