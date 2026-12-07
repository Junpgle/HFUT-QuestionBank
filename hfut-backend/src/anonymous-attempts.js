import {validAttemptId} from './attempt-stats.js';
export const anonymousAnswerKey=value=>value==='忘记了'?'忘记了':typeof value==='string'&&/^[A-Z]{1,26}$/.test(value)?[...new Set(value)].sort().join(''):'Unknown';
export function prepareAnonymousStats(db,results,enabled=true,epoch=null){
 const ack=[],rows=[],seen=new Set();
 for(const x of (Array.isArray(results)?results.slice(0,100):[])){
  if(!x||typeof x.questionId!=='string'||!x.questionId||x.questionId.length>160||x.questionId.startsWith('custom_')||x.questionId.startsWith('PRV-'))continue;
  // Old clients without per-attempt IDs cannot guarantee idempotence. Do not accept them.
  if(!validAttemptId(x.attemptId)||typeof x.isCorrect!=='boolean')continue;
  if(seen.has(x.attemptId))continue;seen.add(x.attemptId);ack.push(x.attemptId);
  if(enabled&&epoch&&x.statsEpoch===epoch)rows.push([x.attemptId,x.questionId,String(x.questionTitle||'').slice(0,4000),String(x.category||'').slice(0,300),x.isCorrect?1:0,anonymousAnswerKey(x.userAnswer)]);
 }
 const statements=[];
 for(let i=0;i<rows.length;i+=15){
  const chunk=rows.slice(i,i+15);
  statements.push(db.prepare('INSERT INTO AnonymousAttemptReceipts(attempt_id,question_id,question_title,category,is_correct,answer_key) VALUES '+chunk.map(()=>'(?,?,?,?,?,?)').join(',')+' ON CONFLICT(attempt_id) DO NOTHING').bind(...chunk.flat()));
 }
 return {statements,ack};
}
