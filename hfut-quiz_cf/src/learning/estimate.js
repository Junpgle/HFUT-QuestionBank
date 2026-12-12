import {learningGridStatus, REQUIRED_STRENGTHENING} from './scheduler.js';

const DEFAULT_PACE={judgment:[8,4,5],single:[12,6,7],multiple:[20,10,12],fill:[18,10,12],big:[40,20,25]};
export const paceStage=kind=>kind==='intro'||kind==='relearn'?0:kind==='review'?2:1;
const validSeconds=n=>Number.isFinite(n)&&n>=0.35&&n<=120;
const sampleLimit=30;
const fullWeight=12;

export function recordPace(pace,type,stage,seconds){
  if(!Object.hasOwn(DEFAULT_PACE,type)||!validSeconds(seconds))return false;
  const key=type+':'+stage;
  pace[key]=[...(Array.isArray(pace[key])?pace[key]:[]),seconds].slice(-sampleLimit);
  return true;
}

function stagePace(pace,type,stage){
  const base=DEFAULT_PACE[type][stage];
  const samples=pace[type+':'+stage];
  const values=Array.isArray(samples)?samples.filter(validSeconds).slice(-sampleLimit).sort((a,b)=>a-b):[];
  if(!values.length)return {seconds:base,personal:false};
  const mid=Math.floor(values.length/2);
  const median=values.length%2?values[mid]:(values[mid-1]+values[mid])/2;
  // 每种题型的每个环节单独校准。样本充足后不再混入默认速度。
  const weight=Math.min(1,values.length/fullWeight);
  return {seconds:base*(1-weight)+median*weight,personal:weight===1};
}

export function estimateLearning({todayIds,cards,plan,now,map,pace}){
  let seconds=0,personal=true;
  const rates=new Map();
  const add=(type,stage,count=1)=>{
    const key=type+':'+stage;
    if(!rates.has(key))rates.set(key,stagePace(pace,type,stage));
    const rate=rates.get(key);
    seconds+=rate.seconds*count;
    personal=personal&&rate.personal;
  };
  if(plan)for(const id of todayIds){
    const card=cards[id];
    const status=learningGridStatus(card,plan,now);
    if(status==='complete'||status==='deferred')continue;
    const raw=map.get(id)?.type;
    const type=Object.hasOwn(DEFAULT_PACE,raw)?raw:'single';
    if(status==='due'){add(type,2);continue;}
    if(status==='new'||status==='relearn')add(type,0);
    add(type,1,Math.max(1,REQUIRED_STRENGTHENING-(card?.strengthCount||0)));
  }
  return {minutes:seconds>0?Math.max(1,Math.round(seconds/60)):0,personal:seconds>0&&personal};
}
