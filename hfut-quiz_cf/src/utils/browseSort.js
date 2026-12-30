import {getQuestionStateKey} from './questionStateKey.js';
// Personal-history sorting for browse only. No learning state is mutated.
export const BROWSE_SORTS=[
  ['original','原始题号'],
  ['wrong-desc','错题次数最多'],
  ['wrong-asc','错题次数最少'],
  ['last-desc','最近刷过'],
  ['last-asc','最久未刷（未刷优先）'],
  ['accuracy-asc','正确率最低'],
  ['accuracy-desc','正确率最高'],
  ['attempt-desc','刷题次数最多'],
  ['attempt-asc','刷题次数最少'],
  ['last-wrong','最近答错'],
  ['unmastered','未掌握优先'],
  ['favorite','收藏优先'],
  ['type','按题型'],
];
const EMPTY=Object.freeze({attempts:0,wrong:0,correct:0,last:null,lastWrong:null});
const TYPES=['single','multiple','judgment','fill','big'];
export const statsFor=(stats,id)=>stats.get(getQuestionStateKey(id))||EMPTY;
export function buildBrowseStats(history=[]){
  const stats=new Map(),seen=new Set();
  for(const h of history){
    if(!h?.questionId||h.action!=='answer')continue;
    if(h.id&&seen.has(h.id))continue;
    if(h.id)seen.add(h.id);
    const correct=h.objectiveCorrect??h.isCorrect;
    if(typeof correct!=='boolean')continue;
    const questionId=getQuestionStateKey(h.questionId);
    const s=stats.get(questionId)||{...EMPTY};
    s.attempts++;
    if(correct)s.correct++;else s.wrong++;
    const ts=Date.parse(h.timestamp);
    if(Number.isFinite(ts)){
      s.last=s.last===null?ts:Math.max(ts,s.last);
      if(!correct)s.lastWrong=s.lastWrong===null?ts:Math.max(ts,s.lastWrong);
    }
    stats.set(questionId,s);
  }
  return stats;
}
const nullable=(a,b,direction)=>a===null?(b===null?0:1):b===null?-1:(a-b)*direction;
export function browseComparator(sort,stats,{masteredIds=new Set(),favoriteIds=new Set()}={}){
  return (a,b)=>{
    const x=statsFor(stats,a.q.id),y=statsFor(stats,b.q.id);
    const accuracy=s=>s.attempts?s.correct/s.attempts:null;
    let cmp=0;
    switch(sort){
      case 'wrong-desc':cmp=y.wrong-x.wrong;break;
      case 'wrong-asc':cmp=x.wrong-y.wrong;break;
      case 'last-desc':cmp=nullable(x.last,y.last,-1);break;
      case 'last-asc':cmp=x.last===null?(y.last===null?0:-1):y.last===null?1:x.last-y.last;break;
      case 'accuracy-asc':cmp=nullable(accuracy(x),accuracy(y),1);break;
      case 'accuracy-desc':cmp=nullable(accuracy(x),accuracy(y),-1);break;
      case 'attempt-desc':cmp=y.attempts-x.attempts;break;
      case 'attempt-asc':cmp=x.attempts-y.attempts;break;
      case 'last-wrong':cmp=nullable(x.lastWrong,y.lastWrong,-1);break;
      case 'unmastered':cmp=Number(masteredIds.has(getQuestionStateKey(a.q.id)))-Number(masteredIds.has(getQuestionStateKey(b.q.id)));break;
      case 'favorite':cmp=Number(favoriteIds.has(getQuestionStateKey(b.q.id)))-Number(favoriteIds.has(getQuestionStateKey(a.q.id)));break;
      case 'type':{const rank=t=>TYPES.includes(t)?TYPES.indexOf(t):TYPES.length;cmp=rank(a.q.type)-rank(b.q.type);break;}
    }
    return cmp||a.number-b.number;
  };
}
export function arrangeBrowseRows({filtered,rows,groups,grouped,sort,compare}){
  if(!grouped)return [...filtered].sort(compare).map(row=>({row,groupLabel:null}));
  const visible=new Set(filtered.map(row=>row.number)),clusters=[],singles=[];
  for(const group of groups){
    const members=group.map(i=>rows[i]).filter(row=>row&&visible.has(row.number)).sort(compare);
    if(members.length<2)singles.push(...members);
    else clusters.push(members);
  }
  if(sort!=='original')clusters.sort((a,b)=>compare(a[0],b[0]));
  const result=[];
  clusters.forEach((members,i)=>members.forEach((row,j)=>result.push({row,groupLabel:j===0?'相似题组 '+(i+1)+' · '+members.length+' 题':null})));
  singles.sort(compare).forEach((row,i)=>result.push({row,groupLabel:i===0?'其他题目 · '+singles.length+' 题':null}));
  return result;
}
