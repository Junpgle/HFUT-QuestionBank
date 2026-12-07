const normalize=value=>String(value??'').normalize('NFKC').replace(/\\s+/gu,' ').trim().toLowerCase();
const answerIndependentTypes=new Set(['fill','big']);

export function privateBankQuestionIdentity(question){
  if(!question||typeof question!=='object')return '';
  const type=String(question.type||'').trim();
  const stem=normalize(question.question);
  const options=Array.isArray(question.options)?question.options.map(normalize):[];
  if(!type||!stem)return '';
  // Fill-in and essay answers are stored in options[0], so they must not be
  // part of identity. For choice questions, all option text is part of identity.
  const identityOptions=answerIndependentTypes.has(type)?[]:options.slice().sort();
  if(!answerIndependentTypes.has(type)&&!identityOptions.length)return '';
  return JSON.stringify([type,stem,identityOptions]);
}

export function privateBankAnswerIdentity(question){
  if(!question||typeof question!=='object')return '';
  const type=String(question.type||'').trim();
  const options=Array.isArray(question.options)?question.options.map(normalize):[];
  let answers=[];
  if(answerIndependentTypes.has(type)){
    answers=options.slice(0,1);
  }else{
    answers=(Array.isArray(question.rawAnswer)?question.rawAnswer:[])
      .map(index=>options[Number(index)]??'')
      .filter(Boolean);
  }
  if(!type||!answers.length)return '';
  return JSON.stringify([type,answers.sort()]);
}

const versionOf=question=>{
  const version=Number(question?.answerChangedAtVersion);
  return Number.isSafeInteger(version)&&version>0?version:1;
};
const addToGroup=(map,key,value)=>{
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(value);
};

/**
 * Match question identity independently from answer correctness.
 * Exact answer matches are paired first. A single remaining old/new pair is
 * treated as an answer correction; ambiguous duplicate groups are never guessed.
 */
export function matchPrivateBankQuestions(existingQuestions,incomingQuestions){
  if(!Array.isArray(existingQuestions)||!Array.isArray(incomingQuestions))return [];
  const oldGroups=new Map(),newGroups=new Map();
  for(const question of existingQuestions){
    if(typeof question?.id!=='string'||!question.id)continue;
    const identity=privateBankQuestionIdentity(question);
    if(identity)addToGroup(oldGroups,identity,question);
  }
  incomingQuestions.forEach((question,index)=>{
    const identity=privateBankQuestionIdentity(question);
    if(identity)addToGroup(newGroups,identity,index);
  });
  const result=incomingQuestions.map(question=>({
    previousId:null,
    status:privateBankQuestionIdentity(question)?'new':'unmatchable',
    answerChanged:false,
    previousLectureId:null,
    previousAnswerChangedAtVersion:1
  }));
  for(const [identity,newIndices] of newGroups){
    const oldRows=oldGroups.get(identity)||[];
    if(!oldRows.length)continue;
    const usedOld=new Set(),usedNew=new Set();
    const matchPair=(old,index)=>{
      usedOld.add(old);usedNew.add(index);
      result[index]={
        previousId:old.id,
        status:'matched',
        answerChanged:privateBankAnswerIdentity(old)!==privateBankAnswerIdentity(incomingQuestions[index]),
        previousLectureId:Number(old.lectureId)||null,
        previousAnswerChangedAtVersion:versionOf(old)
      };
    };
    const pairGroups=(oldPool,newPool,keyOf,onlyUnique=false)=>{
      const oldByKey=new Map(),newByKey=new Map();
      for(const question of oldPool)addToGroup(oldByKey,keyOf(question),question);
      for(const index of newPool)addToGroup(newByKey,keyOf(incomingQuestions[index]),index);
      for(const [key,newRowsForKey] of newByKey){
        const oldRowsForKey=oldByKey.get(key)||[];
        if(!oldRowsForKey.length||(onlyUnique&&(oldRowsForKey.length!==1||newRowsForKey.length!==1)))continue;
        oldRowsForKey.sort((a,b)=>String(a.id).localeCompare(String(b.id)));
        newRowsForKey.sort((a,b)=>a-b);
        const count=Math.min(oldRowsForKey.length,newRowsForKey.length);
        for(let i=0;i<count;i++)matchPair(oldRowsForKey[i],newRowsForKey[i]);
      }
    };
    // First pair by answer, chapter and explanation. Identical duplicates with
    // no distinguishing context remain ambiguous instead of inheriting IDs by order.
    pairGroups(
      oldRows,
      newIndices,
      question=>JSON.stringify([
        privateBankAnswerIdentity(question),
        normalize(question.category),
        normalize(question.explanation)
      ]),
      true
    );
    let oldRemaining=oldRows.filter(question=>!usedOld.has(question));
    let newRemaining=newIndices.filter(index=>!usedNew.has(index));
    // When chapter names changed, an exact answer plus a unique explanation
    // can still safely disambiguate otherwise identical questions.
    pairGroups(
      oldRemaining,
      newRemaining,
      question=>JSON.stringify([privateBankAnswerIdentity(question),normalize(question.explanation)]),
      true
    );
    oldRemaining=oldRows.filter(question=>!usedOld.has(question));
    newRemaining=newIndices.filter(index=>!usedNew.has(index));
    // For corrected answers, use stable chapter + explanation context first.
    // Fall back to chapter alone only when the remaining pair is unique there.
    pairGroups(
      oldRemaining,
      newRemaining,
      question=>JSON.stringify([normalize(question.category),normalize(question.explanation)]),
      true
    );
    oldRemaining=oldRows.filter(question=>!usedOld.has(question));
    newRemaining=newIndices.filter(index=>!usedNew.has(index));
    pairGroups(
      oldRemaining,
      newRemaining,
      question=>normalize(question.explanation),
      true
    );
    oldRemaining=oldRows.filter(question=>!usedOld.has(question));
    newRemaining=newIndices.filter(index=>!usedNew.has(index));
    pairGroups(
      oldRemaining,
      newRemaining,
      question=>normalize(question.category),
      true
    );
    oldRemaining=oldRows.filter(question=>!usedOld.has(question));
    newRemaining=newIndices.filter(index=>!usedNew.has(index));
    // A single remaining pair is safe even if the chapter was renamed.
    if(oldRemaining.length===1&&newRemaining.length===1)matchPair(oldRemaining[0],newRemaining[0]);
    else if(oldRemaining.length&&newRemaining.length){
      for(const index of newRemaining)result[index]={...result[index],status:'ambiguous'};
    }
  }
  return result;
}

export function matchPrivateBankQuestionIds(existingQuestions,incomingQuestions){
  return matchPrivateBankQuestions(existingQuestions,incomingQuestions).map(item=>item.previousId);
}

const chapterKey=name=>String(name??'').normalize('NFKC').replace(/\\s+/gu,' ').trim().toLowerCase();

/**
 * Keep chapter IDs stable by exact name first, then by an unambiguous majority
 * of matched questions. Renames/splits/merges that cannot be proven are assigned
 * fresh IDs rather than risking a stale chapter filter pointing elsewhere.
 */
export function reconcilePrivateBankChapters(existingChapters,incomingChapters,incomingQuestions,matches){
  const oldChapters=Array.isArray(existingChapters)?existingChapters:[];
  const nextChapters=Array.isArray(incomingChapters)?incomingChapters:[];
  const oldById=new Map(oldChapters.map(ch=>[Number(ch.id),ch]).filter(([id,ch])=>Number.isSafeInteger(id)&&id>0&&ch?.name));
  const oldByName=new Map(),newNameCounts=new Map();
  for(const chapter of oldChapters)addToGroup(oldByName,chapterKey(chapter.name),chapter);
  for(const chapter of nextChapters)newNameCounts.set(chapterKey(chapter.name),(newNameCounts.get(chapterKey(chapter.name))||0)+1);
  const mapping=new Map(),usedOldIds=new Set();
  for(const chapter of nextChapters){
    const key=chapterKey(chapter.name),sameName=oldByName.get(key)||[];
    if(sameName.length===1&&newNameCounts.get(key)===1&&!usedOldIds.has(Number(sameName[0].id))){
      const old=sameName[0],id=Number(old.id);
      mapping.set(Number(chapter.id),{id,name:String(chapter.name),oldName:String(old.name),reused:true,renamed:String(old.name)!==String(chapter.name)});
      usedOldIds.add(id);
    }
  }
  const candidates=new Map();
  for(const chapter of nextChapters){
    const incomingId=Number(chapter.id);
    if(mapping.has(incomingId))continue;
    const votes=new Map();
    incomingQuestions.forEach((question,index)=>{
      if(Number(question.lectureId)!==incomingId)return;
      const oldId=Number(matches[index]?.previousLectureId);
      if(oldById.has(oldId))votes.set(oldId,(votes.get(oldId)||0)+1);
    });
    if(votes.size===1){
      const oldId=[...votes.keys()][0];
      if(!usedOldIds.has(oldId))addToGroup(candidates,oldId,chapter);
    }
  }
  for(const [oldId,chapters] of candidates){
    if(chapters.length!==1)continue;
    const chapter=chapters[0],incomingId=Number(chapter.id),old=oldById.get(oldId);
    mapping.set(incomingId,{id:oldId,name:String(chapter.name),oldName:String(old.name),reused:true,renamed:String(old.name)!==String(chapter.name)});
    usedOldIds.add(oldId);
  }
  let nextId=Math.max(0,...oldById.keys())+1;
  for(const chapter of nextChapters){
    const incomingId=Number(chapter.id);
    if(mapping.has(incomingId))continue;
    while(oldById.has(nextId)||[...mapping.values()].some(item=>item.id===nextId))nextId++;
    if(!Number.isSafeInteger(nextId))throw new Error('无法分配新的章节编号');
    mapping.set(incomingId,{id:nextId++,name:String(chapter.name),oldName:null,reused:false,renamed:false});
  }
  const lectures=nextChapters.map(chapter=>({id:mapping.get(Number(chapter.id)).id,name:String(chapter.name)}));
  const questions=incomingQuestions.map(question=>{
    const chapter=mapping.get(Number(question.lectureId));
    if(!chapter)throw new Error('题目章节映射失败');
    return {...question,lectureId:chapter.id,category:chapter.name};
  });
  return {
    lectures,
    questions,
    mapping:nextChapters.map(chapter=>({fromId:Number(chapter.id),...mapping.get(Number(chapter.id))}))
  };
}

export function privateBankAnswerChangedQuestionIds(questions,seenVersion){
  // Version 1 is the baseline for banks created before answer revisions were tracked.
  const previousVersion=Math.max(1,Number(seenVersion)||1);
  return new Set((Array.isArray(questions)?questions:[])
    .filter(question=>typeof question?.id==='string'&&Number(question.answerChangedAtVersion||1)>previousVersion)
    .map(question=>question.id));
}

export function getPrivateBankAnswerRevisionResets(questions,history,seenVersion){
  const candidateIds=privateBankAnswerChangedQuestionIds(questions,seenVersion);
  const questionsById=new Map((Array.isArray(questions)?questions:[]).map(question=>[question.id,question]));
  const historyAfterRevision=(Array.isArray(history)?history:[]).filter(item=>{
    if(!item||!['answer','memorize'].includes(item.action)||typeof item.questionId!=='string')return false;
    const requiredVersion=Number(questionsById.get(item.questionId)?.answerChangedAtVersion||1);
    const recordedVersion=Number(item.answerRevisionVersion);
    return Number.isSafeInteger(recordedVersion)&&recordedVersion>=requiredVersion;
  });
  const answeredAfterCorrection=new Set(historyAfterRevision.filter(item=>item.action==='answer').map(item=>item.questionId));
  const masteryEvidenceAfterCorrection=new Set(historyAfterRevision
    .filter(item=>item.action==='answer'&&item.countMastered!==false)
    .map(item=>item.questionId));
  const memorizedAfterCorrection=new Set(historyAfterRevision.filter(item=>item.action==='memorize').map(item=>item.questionId));
  return {
    resetWrongIds:new Set([...candidateIds].filter(id=>!answeredAfterCorrection.has(id))),
    resetMasteryIds:new Set([...candidateIds].filter(id=>questionsById.get(id)?.masteryEligible===false||!masteryEvidenceAfterCorrection.has(id))),
    resetMemorizedIds:new Set([...candidateIds].filter(id=>!memorizedAfterCorrection.has(id)))
  };
}
