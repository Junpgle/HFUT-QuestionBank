const normalize=value=>String(value??'').normalize('NFKC').replace(/\\s+/gu,' ').trim().toLowerCase();
const normalizeIgnoringDe=value=>normalize(value).replace(/的/g,'');
const answerIndependentTypes=new Set(['fill','big']);

function buildQuestionIdentity(question,norm){
  if(!question||typeof question!=='object')return '';
  const type=String(question.type||'').trim();
  const stem=norm(question.question);
  const options=Array.isArray(question.options)?question.options.map(norm):[];
  if(!type||!stem)return '';
  // Fill-in and essay answers are stored in options[0], so they must not be
  // part of identity. For choice questions, all option text is part of identity.
  const identityOptions=answerIndependentTypes.has(type)?[]:options.slice().sort();
  if(!answerIndependentTypes.has(type)&&!identityOptions.length)return '';
  return JSON.stringify([type,stem,identityOptions]);
}

function buildAnswerIdentity(question,norm){
  if(!question||typeof question!=='object')return '';
  const type=String(question.type||'').trim();
  const options=Array.isArray(question.options)?question.options.map(norm):[];
  const answers=answerIndependentTypes.has(type)
    ?options.slice(0,1)
    :(Array.isArray(question.rawAnswer)?question.rawAnswer:[])
      .map(index=>options[Number(index)]??'')
      .filter(Boolean);
  if(!type||!answers.length)return '';
  return JSON.stringify([type,answers.sort()]);
}

export function privateBankQuestionIdentity(question){
  return buildQuestionIdentity(question,normalize);
}

export function privateBankAnswerIdentity(question){
  return buildAnswerIdentity(question,normalize);
}

const privateBankQuestionIdentityIgnoringDe=question=>buildQuestionIdentity(question,normalizeIgnoringDe);
const privateBankAnswerIdentityIgnoringDe=question=>{
  const type=String(question?.type||'').trim();
  return answerIndependentTypes.has(type)
    ?privateBankAnswerIdentity(question)
    :buildAnswerIdentity(question,normalizeIgnoringDe);
};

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
    mergedPreviousIds:[],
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
        mergedPreviousIds:[],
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
      question=>normalize(question.category),
      true
    );
    oldRemaining=oldRows.filter(question=>!usedOld.has(question));
    newRemaining=newIndices.filter(index=>!usedNew.has(index));
    // If one or more old copies collapse into fewer incoming copies, preserve one
    // stable ID and attach every redundant old ID as an alias. This is safe only
    // when all remaining old copies share the same answer; different old answers
    // must remain ambiguous so a correction is never merged with the wrong item.
    if(oldRemaining.length&&newRemaining.length){
      const oldAnswerKeys=new Set(oldRemaining.map(privateBankAnswerIdentity));
      const newAnswerKeys=new Set(newRemaining.map(index=>privateBankAnswerIdentity(incomingQuestions[index])));
      const canMergeOldDuplicates=oldRemaining.length>newRemaining.length
        &&oldAnswerKeys.size===1&&!oldAnswerKeys.has('')
        &&newAnswerKeys.size===1&&!newAnswerKeys.has('');
      if(canMergeOldDuplicates){
        const orderedNew=[...newRemaining].sort((a,b)=>a-b);
        const remainingOld=[...oldRemaining].sort((a,b)=>String(a.id).localeCompare(String(b.id)));
        for(const index of orderedNew){
          const chapterKey=normalize(incomingQuestions[index].category);
          const chapterMatch=remainingOld.findIndex(question=>normalize(question.category)===chapterKey);
          const oldIndex=chapterMatch>=0?chapterMatch:0;
          const [oldQuestion]=remainingOld.splice(oldIndex,1);
          matchPair(oldQuestion,index);
        }
        result[orderedNew[0]].mergedPreviousIds=remainingOld.map(question=>question.id);
        const primaryOld=oldRows.find(question=>question.id===result[orderedNew[0]].previousId);
        result[orderedNew[0]].previousAnswerChangedAtVersion=Math.max(
          versionOf(primaryOld),
          ...remainingOld.map(versionOf)
        );
      }else if(oldRemaining.length===1&&newRemaining.length===1){
        // A single remaining pair is safe even if the chapter was renamed.
        matchPair(oldRemaining[0],newRemaining[0]);
      }else{
        for(const index of newRemaining)result[index]={...result[index],status:'ambiguous'};
      }
    }
    // Some duplicate copies may already have been disambiguated by answer,
    // chapter or explanation. If an old copy remains after every incoming row
    // was matched, fold it into an already matched row only when its old answer
    // is identical to that row's previous answer.
    if(oldRemaining.length&&!newRemaining.length){
      const oldById=new Map(oldRows.map(question=>[question.id,question]));
      const matchedIncoming=newIndices.filter(index=>usedNew.has(index)&&result[index].status==='matched'&&result[index].previousId);
      for(const oldQuestion of oldRemaining){
        const candidates=matchedIncoming.filter(index=>{
          const primaryOld=oldById.get(result[index].previousId);
          return primaryOld&&privateBankAnswerIdentity(primaryOld)===privateBankAnswerIdentity(oldQuestion);
        });
        if(!candidates.length)continue;
        candidates.sort((a,b)=>{
          const target=incomingQuestions[a],other=incomingQuestions[b];
          const aChapter=normalize(target.category)===normalize(oldQuestion.category)?0:1;
          const bChapter=normalize(other.category)===normalize(oldQuestion.category)?0:1;
          const aExplanation=normalize(target.explanation)===normalize(oldQuestion.explanation)?0:1;
          const bExplanation=normalize(other.explanation)===normalize(oldQuestion.explanation)?0:1;
          return aChapter-bChapter||aExplanation-bExplanation||a-b;
        });
        const target=result[candidates[0]];
        target.mergedPreviousIds=[...new Set([...(target.mergedPreviousIds||[]),oldQuestion.id])];
        target.previousAnswerChangedAtVersion=Math.max(Number(target.previousAnswerChangedAtVersion)||1,versionOf(oldQuestion));
      }
    }
  }
  // Conservative 1-to-1 fallback: ignore differences in "的" after all exact
  // identity passes and duplicate merges finish, never guessing ambiguous groups.
  const claimedOldIds=new Set();
  for(const item of result){
    if(item.previousId)claimedOldIds.add(item.previousId);
    for(const oldId of item.mergedPreviousIds||[])claimedOldIds.add(oldId);
  }
  const oldDeGroups=new Map(),newDeGroups=new Map();
  for(const question of existingQuestions){
    if(typeof question?.id!=='string'||!question.id||claimedOldIds.has(question.id))continue;
    const identity=privateBankQuestionIdentityIgnoringDe(question);
    if(identity)addToGroup(oldDeGroups,identity,question);
  }
  incomingQuestions.forEach((question,index)=>{
    if(result[index]?.status!=='new')return;
    const identity=privateBankQuestionIdentityIgnoringDe(question);
    if(identity)addToGroup(newDeGroups,identity,index);
  });
  for(const [identity,newIndices] of newDeGroups){
    const oldRows=oldDeGroups.get(identity)||[];
    if(newIndices.length!==1||oldRows.length!==1)continue;
    const old=oldRows[0],index=newIndices[0];
    result[index]={
      previousId:old.id,
      mergedPreviousIds:[],
      status:'matched',
      answerChanged:privateBankAnswerIdentityIgnoringDe(old)!==privateBankAnswerIdentityIgnoringDe(incomingQuestions[index]),
      previousLectureId:Number(old.lectureId)||null,
      previousAnswerChangedAtVersion:versionOf(old),
      ignoredDe:true
    };
  }
  return result;
}

export function matchPrivateBankQuestionIds(existingQuestions,incomingQuestions){
  return matchPrivateBankQuestions(existingQuestions,incomingQuestions).map(item=>item.previousId);
}

/**
 * Validate and normalize encrypted question-ID aliases. Each alias points
 * directly to a live question ID so migrations remain idempotent across versions.
 */
export function normalizePrivateBankQuestionAliases(rawAliases,bankId,questionIds){
  if(rawAliases==null)return [];
  if(!Array.isArray(rawAliases)||rawAliases.length>10000)throw new Error('私有题库题目合并映射数量不合法');
  const prefix='PRV-'+String(bankId||'')+'-Q';
  const isBankId=id=>typeof id==='string'&&id.startsWith(prefix)&&/^[1-9][0-9]*$/.test(id.slice(prefix.length));
  const liveIds=new Set(Array.from(questionIds||[]));
  const aliases=new Map();
  for(const raw of rawAliases){
    const fromId=String(raw?.fromId||''),toId=String(raw?.toId||'');
    if(!isBankId(fromId)||!isBankId(toId)||fromId===toId||liveIds.has(fromId)||!liveIds.has(toId)){
      throw new Error('私有题库包含无效的题目合并映射');
    }
    const previous=aliases.get(fromId);
    if(previous&&previous!==toId)throw new Error('私有题库包含冲突的题目合并映射');
    aliases.set(fromId,toId);
  }
  return [...aliases.entries()]
    .sort(([a],[b])=>a.localeCompare(b))
    .map(([fromId,toId])=>({fromId,toId}));
}

/**
 * Move local/cloud progress from duplicate question IDs onto their surviving ID.
 * Set-valued progress is unioned; streaks use the maximum; the latest answer
 * across merged histories decides whether the surviving item remains in wrongIds.
 */
export function migratePrivateBankProgressAliases(progress={},aliases=[]){
  const aliasMap=new Map((Array.isArray(aliases)?aliases:[])
    .filter(item=>item?.fromId&&item?.toId&&item.fromId!==item.toId)
    .map(item=>[String(item.fromId),String(item.toId)]));
  if(!aliasMap.size)return {
    brushedIds:new Set(progress.brushedIds||[]),
    memorizedIds:new Set(progress.memorizedIds||[]),
    masteredIds:new Set(progress.masteredIds||[]),
    wrongIds:new Set(progress.wrongIds||[]),
    favoriteIds:new Set(progress.favoriteIds||[]),
    correctStreaks:{...(progress.correctStreaks||{})},
    history:Array.isArray(progress.history)?progress.history:[]
  };
  const remapSet=value=>{
    const next=new Set();
    const source=value instanceof Set||Array.isArray(value)?value:[];
    for(const id of source){
      next.add(aliasMap.get(String(id))||id);
    }
    return next;
  };
  const history=(Array.isArray(progress.history)?progress.history:[]).map(item=>{
    const target=aliasMap.get(String(item?.questionId||''));
    return target?{...item,questionId:target}:item;
  });
  const correctStreaks={...(progress.correctStreaks||{})};
  for(const [fromId,toId] of aliasMap){
    if(Object.prototype.hasOwnProperty.call(correctStreaks,fromId)){
      correctStreaks[toId]=Math.max(Number(correctStreaks[toId])||0,Number(correctStreaks[fromId])||0);
      delete correctStreaks[fromId];
    }
  }
  const wrongIds=remapSet(progress.wrongIds);
  const masteredIds=remapSet(progress.masteredIds);
  const latestAnswers=new Map();
  for(const item of history){
    if(item?.action!=='answer'||typeof item.isCorrect!=='boolean'||!item.questionId)continue;
    const timestamp=Number.isFinite(Date.parse(item.timestamp))?Date.parse(item.timestamp):0;
    const previous=latestAnswers.get(item.questionId);
    if(!previous||timestamp>=previous.timestamp)latestAnswers.set(item.questionId,{timestamp,isCorrect:item.isCorrect});
  }
  for(const [questionId,answer] of latestAnswers){
    if(answer.isCorrect){
      wrongIds.delete(questionId);
    }else{
      wrongIds.add(questionId);
      masteredIds.delete(questionId);
      delete correctStreaks[questionId];
    }
  }
  return {
    brushedIds:remapSet(progress.brushedIds),
    memorizedIds:remapSet(progress.memorizedIds),
    masteredIds,
    wrongIds,
    favoriteIds:remapSet(progress.favoriteIds),
    correctStreaks,
    history
  };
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
