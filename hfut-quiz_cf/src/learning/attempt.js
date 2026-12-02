import {wrongSelectionTexts} from '../utils/questionSearch.js';

// Memory rating is not objective correctness. Only completed recall attempts count.
export function learningAttempt(q,task,answer,rating,event){
  if(!q||['intro','relearn'].includes(task?.kind)||!event||!answer?.result)return null;
  const disputed=q.masteryEligible===false;
  const subjective=q.type==='big'||answer.result==='self'||disputed;
  const assisted=answer.result==='hint'||answer.usedHint===true;
  const objective=!subjective&&!assisted&&['correct','wrong','forgot'].includes(answer.result);
  const isCorrect=objective&&answer.result==='correct';
  const personalCorrect=subjective?rating>=3:isCorrect&&rating>=2;
  const userAnswer=q.type==='fill'?(answer.inputs||[]).map(x=>String(x??'')).join('；'):
    subjective&&!disputed?String(answer.text||''):(answer.selected||[]).map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<26).sort((a,b)=>a-b).map(x=>String.fromCharCode(65+x)).join('');
  return {attemptId:event.id,questionId:q.id,questionType:q.type,questionTitle:q.question||'',category:q.category||'',
    isCorrect,personalCorrect,objective,countMastered:!disputed&&personalCorrect&&rating>=3,
    userAnswer:(answer.result==='forgot'?'忘记了':userAnswer).slice(0,200),timestamp:new Date(event.at).toISOString(),
    ...(objective&&answer.result==='wrong'&&['single','multiple'].includes(q.type)?{wrongOptionTexts:wrongSelectionTexts(q,answer.selected||[])}:{})};
}
