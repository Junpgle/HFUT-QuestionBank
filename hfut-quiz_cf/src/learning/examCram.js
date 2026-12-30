import {getQuestionStateKey} from '../utils/questionStateKey.js';
// Public exam windows use Beijing calendar dates, independently of personal plans.
// The 2026-12-05 public window applies to all banks; later dates may target individual subjects.
export const PUBLIC_EXAMS=[{date:'2026-12-05',subjects:['*']}];
const DAY=86400000;
export function publicExamWindow(subject,now=Date.now(),exams=PUBLIC_EXAMS){
  if(!subject)return null;
  return exams.find(exam=>{
    if(!exam.subjects.includes('*')&&!exam.subjects.includes(subject))return false;
    const start=Date.parse(exam.date+'T00:00:00+08:00');
    return Number.isFinite(start)&&now>=start-DAY&&now<start+DAY;
  })||null;
}
export function examAttempts(history,exam,ids){
  const isDateExam=typeof exam==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(exam);
  const start=isDateExam?Date.parse(exam+'T00:00:00+08:00')-DAY:null;
  const seen=new Set();
  return [...(history||[])].filter(h=>{
    const t=Date.parse(h.timestamp);
    if(h.source!=='exam-cram'||h.exam!==exam||!ids.has(h.questionId)||!h.id||seen.has(h.id)||!Number.isFinite(t))return false;
    if(isDateExam&&!(t>=start))return false;
    seen.add(h.id);return true;
  }).sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp)||String(a.id).localeCompare(String(b.id)));
}
export function summarizeCram(ids,attempts){
  const stats=new Map();
  let correct=0;
  for(const [index,a] of attempts.entries()){
    const key=getQuestionStateKey(a.questionId);
    const old=stats.get(key)||{count:0,streak:0,wrong:0};
    const ok=a.isCorrect===true;
    if(ok)correct++;
    stats.set(key,{count:old.count+1,streak:ok?old.streak+1:0,wrong:old.wrong+Number(!ok),last:index,correct:ok});
  }
  let round=Infinity,weak=0,covered=0;
  for(const id of [...new Set(ids.map(getQuestionStateKey))]){
    const s=stats.get(id);round=Math.min(round,s?.count||0);
    if(s)covered++;
    if(s&&!s.correct)weak++;
  }
  return {stats,total:attempts.length,correct,covered,weak,round:Number.isFinite(round)?round+1:1};
}
// At least every other pick favors coverage. Due mistakes reappear after four other
// answers, while a recent-question guard prevents immediate repeats in tiny banks.
export function nextCramQuestion(ids,attempts,{wrongIds=new Set(),masteredIds=new Set(),brushedIds=new Set()}={}){
  if(!ids.length)return null;
  const {stats}=summarizeCram(ids,attempts),n=attempts.length;
  const recent=new Set(attempts.slice(-Math.min(3,ids.length-1)).map(a=>a.questionId));
  // slice(-0) would select the whole list for a one-question bank.
  if(ids.length===1)recent.clear();
  const candidates=ids.filter(id=>!recent.has(id));
  const pool=candidates.length?candidates:ids;
  const stateOf=id=>getQuestionStateKey(id);
  const due=pool.filter(id=>{const s=stats.get(stateOf(id));return s&&!s.correct&&n-s.last>=5;});
  if(due.length&&n%2===0)return due.sort((a,b)=>stats.get(stateOf(a)).last-stats.get(stateOf(b)).last)[0];
  const priority=id=>{const key=stateOf(id);const s=stats.get(key);return (s&&!s.correct?8:0)+(wrongIds.has(key)?4:0)+(!brushedIds.has(key)?2:0)+(!masteredIds.has(key)?1:0)-Math.min(s?.streak||0,3);};
  return [...pool].sort((a,b)=>(stats.get(stateOf(a))?.count||0)-(stats.get(stateOf(b))?.count||0)||priority(b)-priority(a)||(stats.get(stateOf(a))?.last??-1)-(stats.get(stateOf(b))?.last??-1)||String(a).localeCompare(String(b)))[0];
}
