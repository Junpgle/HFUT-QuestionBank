import registry from '../../hfut-quiz_cf/src/config/community-banks.json' with {type:'json'};
import {COMMUNITY_SUBJECT,communityQuestionBelongs} from '../../hfut-quiz_cf/src/utils/communityBankContract.js';
// 本地已部署清单始终可用；已合并新题库由可信 main 清单增量识别，无需每次重部署 Worker。
const url='https://raw.githubusercontent.com/Junpgle/HFUT-QuestionBank/main/hfut-quiz_cf/src/config/community-banks.json';
let remoteIds=new Set(),expires=0,pending=null;
const builtIn=new Set(registry.map(x=>x.id));
const validRegistryEntry=x=>!!x&&((COMMUNITY_SUBJECT.test(x.id)&&x.file===x.id+'.json')||(x.id==='microfilm'&&x.file==='microfilm.json'&&x.microfilmBank===true));
export {communityQuestionBelongs};
export async function registeredCommunitySubject(subject){
 if(typeof subject!=='string')return false;
 if(builtIn.has(subject))return true;
 if(!COMMUNITY_SUBJECT.test(subject))return false;
 if(Date.now()>=expires){
  if(!pending)pending=(async()=>{
   try{
    const r=await fetch(url,{redirect:'manual',headers:{Accept:'application/json'},signal:AbortSignal.timeout(4000)});
    if((r.status>=300&&r.status<400)||!r.ok)throw Error('registry unavailable');
    const data=await r.text();if(data.length>1000000)throw Error('registry too large');
    const list=JSON.parse(data);
    if(!Array.isArray(list)||list.some(x=>!validRegistryEntry(x)))throw Error('invalid registry');
    remoteIds=new Set(list.map(x=>x.id));expires=Date.now()+300000;
   }catch{expires=Date.now()+30000;}
   finally{pending=null;}
  })();
  await pending;
 }
 return remoteIds.has(subject);
}
