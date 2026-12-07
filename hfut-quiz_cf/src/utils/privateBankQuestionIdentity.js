const normalize=value=>String(value??'').normalize('NFKC').replace(/\\s+/gu,' ').trim();

// Match the same question across private-bank versions. Chapter names, explanation
// text and option order are deliberately excluded; answer meaning is compared by text.
export function privateBankQuestionIdentity(question){
  if(!question||typeof question!=='object')return '';
  const type=String(question.type||'').trim();
  const stem=normalize(question.question);
  const options=Array.isArray(question.options)?question.options.map(normalize):[];
  const answerTexts=(Array.isArray(question.rawAnswer)?question.rawAnswer:[])
    .map(index=>options[Number(index)]??'')
    .filter(Boolean)
    .sort();
  if(!type||!stem||!options.length||!answerTexts.length)return '';
  return JSON.stringify([type,stem,options.slice().sort(),answerTexts]);
}

export function matchPrivateBankQuestionIds(existingQuestions,incomingQuestions){
  if(!Array.isArray(existingQuestions)||!Array.isArray(incomingQuestions))return [];
  const pools=new Map();
  for(const question of existingQuestions){
    if(typeof question?.id!=='string'||!question.id)continue;
    const key=privateBankQuestionIdentity(question);
    if(!key)continue;
    if(!pools.has(key))pools.set(key,[]);
    pools.get(key).push(question.id);
  }
  return incomingQuestions.map(question=>{
    const key=privateBankQuestionIdentity(question);
    const pool=key?pools.get(key):null;
    return pool?.length?pool.shift():null;
  });
}
