// 记录 UTC 秒区间；以本地日历展示，重叠时间只归属一个科目和模式。
export const DAY_SECONDS=86400;
export const MODES=['quiz','memorize','smart-learning','mistakes','favorites'];
export const MODE_LABELS={quiz:'刷题',memorize:'背题','smart-learning':'智能学习',mistakes:'错题',favorites:'收藏练习'};
export const IDLE_MS=300000, TICK_MS=10000, MAX_TICK_MS=15000;
export const utcDay=s=>Math.floor(s/DAY_SECONDS);
export const isSubject=s=>typeof s==='string'&&s.length>0&&s.length<=160&&/^[a-zA-Z0-9_-]+$/.test(s);
export function validSpan(x,day){
  return Array.isArray(x)&&x.length===4&&Number.isSafeInteger(x[0])&&Number.isSafeInteger(x[1])&&x[0]>=0&&x[1]>x[0]&&x[1]-x[0]<=DAY_SECONDS&&isSubject(x[2])&&MODES.includes(x[3])&&(day===undefined||(utcDay(x[0])===day&&utcDay(x[1]-1)===day));
}
export function splitSpan(start,end,subject,mode){
  const out=[];
  for(let a=Math.floor(start/1000),b=Math.floor(end/1000);a<b;){
    const day=utcDay(a),stop=Math.min(b,(day+1)*DAY_SECONDS);
    out.push([day,[a,stop,subject,mode]]);a=stop;
  }
  return out;
}
// 固定字典序裁决同一秒的科目/模式归属，保证合并交换律、结合律、幂等性。
export function mergeSpans(...lists){
  const events=[];
  for(const list of lists)for(const x of list||[])if(validSpan(x)){
    const key=x[2]+':'+x[3];events.push([x[0],key,1],[x[1],key,-1]);
  }
  events.sort((a,b)=>a[0]-b[0]);
  const active=new Map(),out=[];let previous=null;
  for(let i=0;i<events.length;){
    const at=events[i][0];
    if(previous!==null&&at>previous&&active.size){
      const key=[...active.keys()].sort()[0], [subject,mode]=key.split(':');
      const last=out.at(-1);
      if(last&&last[1]===previous&&last[2]===subject&&last[3]===mode)last[1]=at;
      else out.push([previous,at,subject,mode]);
    }
    while(i<events.length&&events[i][0]===at){
      const [,key,delta]=events[i++],n=(active.get(key)||0)+delta;
      if(n)active.set(key,n);else active.delete(key);
    }
    previous=at;
  }
  return out;
}
// 只计算确实处于前台、未超过空闲阈值的时间；系统休眠/定时器长时间暂停时不补计。
export function eligibleSpan(last,now,lastActivity,foreground){
  if(!foreground||now<last)return null;
  const end=Math.min(now,lastActivity+IDLE_MS,last+MAX_TICK_MS);
  return end>last?[last,end]:null;
}
export function localDateKey(at=Date.now()){
  const d=new Date(at);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function summarizeStudyTime(rows){
  const days={};let total=0;
  for(const spans of Object.values(rows))for(const [start,end,subject,mode] of spans){
    let a=start;
    while(a<end){
      const d=new Date(a*1000),day=localDateKey(a*1000);
      d.setHours(24,0,0,0);const b=Math.min(end,Math.floor(d.getTime()/1000));
      if(b<=a)break;
      const seconds=b-a,entry=days[day]??={total:0,modes:{},subjects:{}};
      entry.total+=seconds;entry.modes[mode]=(entry.modes[mode]||0)+seconds;
      entry.subjects[subject]=(entry.subjects[subject]||0)+seconds;total+=seconds;a=b;
    }
  }
  return {days,total};
}
export function recentDays(count,now=Date.now()){
  const d=new Date(now);d.setHours(0,0,0,0);
  return Array.from({length:count},(_,i)=>{const day=new Date(d);day.setDate(day.getDate()-(count-1-i));return localDateKey(day.getTime());});
}
export function formatStudyTime(s=0){
  s=Math.max(0,Math.floor(s));if(!s)return '0 分钟';if(s<60)return s+' 秒';
  const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' 小时'+(m?' '+m+' 分钟':''):m+' 分钟';
}
