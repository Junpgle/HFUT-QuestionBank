import {useEffect,useState} from 'react';
import {api} from '../api';
import {mergeSpans,validSpan,splitSpan,eligibleSpan,IDLE_MS,TICK_MS,summarizeStudyTime,isSubject,MODES} from './studyTimeIntervals.js';

const PREFIX='hf_study_time_v1:',EVENT='qbank-study-time-change';
const owner=user=>String(user?.id??'guest');
const prefix=id=>PREFIX+encodeURIComponent(id)+':';
// 同一次页面加载仅使用一个写入键，不因切题或模式切换产生大量碎片。
const tabSession=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const notify=()=>window.dispatchEvent(new Event(EVENT));
function read(key){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a:[];}catch{return [];}}
function write(key,spans){try{localStorage.setItem(key,JSON.stringify(spans));return true;}catch{return false;}}
function collect(id){
  const local={},remote={},p=prefix(id);
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);if(!key?.startsWith(p))continue;
      const [kind,dayText]=key.slice(p.length).split(':');const day=Number(dayText);
      if(!Number.isSafeInteger(day)||!['local','remote'].includes(kind))continue;
      const list=read(key).filter(x=>validSpan(x,day)),target=kind==='local'?local:remote;
      target[day]=mergeSpans(target[day],list);
    }
  }catch{/* 存储不可用时保留空报表，不阻断学习 */}
  return {local,remote};
}
function combined(id){
  const {local,remote}=collect(id),rows={};
  for(const day of new Set([...Object.keys(local),...Object.keys(remote)]))rows[day]=mergeSpans(local[day],remote[day]);
  return rows;
}
export function useStudyTimeSummary(user,active=true){
  const id=owner(user);
  const [snapshot,setSnapshot]=useState(()=>({id,data:summarizeStudyTime(combined(id))}));
  useEffect(()=>{
        if(!active)return;
    const refresh=()=>setSnapshot({id,data:summarizeStudyTime(combined(id))});
    refresh();window.addEventListener(EVENT,refresh);window.addEventListener('storage',refresh);
    const timer=setInterval(refresh,30000);
    return ()=>{clearInterval(timer);window.removeEventListener(EVENT,refresh);window.removeEventListener('storage',refresh);};
  },[id,active]);
  return snapshot.id===id?snapshot.data:summarizeStudyTime(combined(id));
}
export function useStudyTimeTracker({user,subject,mode,enabled}){
  const id=owner(user);
  useEffect(()=>{
    if(!enabled||!isSubject(subject)||!MODES.includes(mode))return;
    const session=tabSession,p=prefix(id);
    let last=Date.now(),lastActivity=last,foreground=!document.hidden&&document.hasFocus(),failed=false;
    function flush(now=Date.now()){
      const span=eligibleSpan(last,now,lastActivity,foreground);last=now;if(!span)return;
      for(const [day,x] of splitSpan(...span,subject,mode)){
        const key=p+'local:'+day+':'+session;
        if(write(key,mergeSpans(read(key),[x])))notify();
        else if(!failed){failed=true;console.warn('[Study time] 本地存储不足，无法保存学习时长');}
      }
    }
    function resume(){
      if(document.hidden)return;
      if(foreground){flush();lastActivity=Date.now();return;}
      last=lastActivity=Date.now();foreground=true;
    }
    function pause(){flush();foreground=false;}
    function activity(){
      if(document.hidden)return;
      if(!foreground){resume();return;}
      const now=Date.now();if(now-lastActivity>=IDLE_MS)flush(now);
      lastActivity=now;
    }
    function visibility(){if(document.hidden)pause();else if(document.hasFocus())resume();}
    const events=['pointerdown','keydown','wheel','touchstart','scroll'];
    for(const e of events)window.addEventListener(e,activity,{passive:true,capture:true});
    window.addEventListener('focus',resume);window.addEventListener('blur',pause);
    window.addEventListener('pagehide',pause);window.addEventListener('pageshow',visibility);
    document.addEventListener('visibilitychange',visibility);
    const timer=setInterval(()=>flush(),TICK_MS);
    return ()=>{
      pause();clearInterval(timer);
      for(const e of events)window.removeEventListener(e,activity,true);
      window.removeEventListener('focus',resume);window.removeEventListener('blur',pause);
      window.removeEventListener('pagehide',pause);window.removeEventListener('pageshow',visibility);
      document.removeEventListener('visibilitychange',visibility);
    };
  },[id,subject,mode,enabled]);
}
const running=new Map(),lastAttempt=new Map(),lastPull=new Map();
const authorized=id=>String(api.getCurrentUser()?.id)===id&&!!api.getCurrentUser()?.privacy?.cloudSync;
function pendingDays(id){
  const {local,remote}=collect(id);
  return Object.keys(local).map(Number).sort((a,b)=>b-a).flatMap(day=>{
    // 自定义题库保持本地，不上传题库 ID 或其他信息。
    const spans=local[day].filter(x=>!x[2].startsWith('custom_'));
    const merged=mergeSpans(remote[day],spans);
    return JSON.stringify(merged)===JSON.stringify(remote[day]||[])?[]:[{day,spans}];
  });
}
function cacheRemote(id,rows){
  for(const row of rows||[]){
    if(!Number.isSafeInteger(row?.day)||!Array.isArray(row.spans))continue;
    const key=prefix(id)+'remote:'+row.day;
    write(key,mergeSpans(read(key),row.spans.filter(x=>validSpan(x,row.day))));
  }
  notify();
}
export async function syncStudyTime(user,{history=false,force=false}={}){
  const id=owner(user);
  if(!user?.privacy?.cloudSync||!authorized(id)||navigator.onLine===false)return;
  if(running.has(id)){await running.get(id);if(!history)return;}
  if(!force&&!history&&Date.now()-(lastAttempt.get(id)||0)<300000)return;
  const pending=pendingDays(id);
  // 无待上传时降低拉取频率；持续学习才每五分钟批量同步。
  if(!pending.length&&!history&&!force&&Date.now()-(lastPull.get(id)||0)<1800000)return;
  lastAttempt.set(id,Date.now());
  const job=(async()=>{
    let before=null,more=true;
    // 每次最多上传 10 天；首次查看报表时分批拉取历史。
    do{
      if(!authorized(id))return;
      const days=pending.splice(0,10);
      const response=await api.request('/study-time/exchange','POST',{days,before});
      if(!authorized(id))return;
      if(!response?.success||String(response.userId)!==id||!Array.isArray(response.rows))throw Error('学习时长同步响应无效');
      cacheRemote(id,[...response.rows,...(response.updated||[])]);
      more=history&&Number.isSafeInteger(response.nextBefore)&&(before===null||response.nextBefore<before);
      before=more?response.nextBefore:null;
    }while(pending.length||more);
    lastPull.set(id,Date.now());
  })();
  running.set(id,job);
  try{await job;}finally{if(running.get(id)===job)running.delete(id);}
}
export function useStudyTimeSync(user,{history=false}={}){
  const id=owner(user),cloud=!!user?.privacy?.cloudSync;
  const [status,setStatus]=useState('');
  useEffect(()=>{
    if(!cloud)return;
    let active=true;
    const run=(full=false,force=false)=>syncStudyTime(user,{history:full,force}).then(()=>{if(active)setStatus('');}).catch(()=>{if(active)setStatus('云同步暂不可用，学习时长已保存在本地。');});
    run(history);const timer=setInterval(()=>run(),300000);
    const online=()=>run(false,true);window.addEventListener('online',online);
    const focus=()=>{if(!document.hidden)run();};window.addEventListener('focus',focus);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('online',online);window.removeEventListener('focus',focus);};
  },[id,cloud,history]);
  return cloud?status:'';
}
