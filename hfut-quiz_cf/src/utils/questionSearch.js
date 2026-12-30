import {getQuestionStateKey} from './questionStateKey.js';
// Shared by the dashboard and in-session comparison. Search never mutates the bank.
const norm=value=>String(value??'').normalize('NFKC').toLowerCase().trim();
const options=q=>Array.isArray(q.options)?q.options:[];
const searchHaystack=(q,scope='all')=>{
  if(scope==='stem')return norm(q.question);
  if(scope==='stem_options')return [q.question,...options(q)].map(norm).join('\n');
  return [q.question,...options(q),q.explanation].map(norm).join('\n');
};
const text=q=>searchHaystack(q,'all');
export function parseSearchTerms(keyword){
  const raw=norm(keyword);
  if(!raw)return [];
  return [...new Set(raw.split(/[\s|｜,，、;；]+/).filter(Boolean))];
}
export function matchesSearchKeyword(q,keyword,scope='all',questionNumber=null){
  const terms=parseSearchTerms(keyword);
  if(!terms.length)return true;
  const haystack=searchHaystack(q,scope);
  const numText=questionNumber!=null?String(questionNumber):null;
  return terms.some(term=>(numText!==null&&numText===term)||haystack.includes(term));
}
export function matchingOptions(q,keyword){
  const terms=parseSearchTerms(keyword);
  return terms.length?options(q).filter(option=>{
    const text=norm(option);
    return terms.some(term=>text.includes(term));
  }):[];
}
export const defaultSearchFilters=()=>({lectureId:0,type:'all',includeAnswered:true,includeUnanswered:true,onlyFavorites:false,searchScope:'all'});
export function searchQuestionBank(questions,keyword,filters=defaultSearchFilters(),brushedIds=new Set(),favoriteIds=new Set()){
  const terms=parseSearchTerms(keyword);
  if(!terms.length&&!filters.onlyFavorites)return [];
  const scope=filters?.searchScope||'all';
  return questions.filter(q=>
    (!terms.length||matchesSearchKeyword(q,keyword,scope))&&
    (!filters.lectureId||Number(q.lectureId)===Number(filters.lectureId))&&
    (filters.type==='all'||q.type===filters.type)&&
    (!filters.onlyFavorites||favoriteIds.has(getQuestionStateKey(q.id)))&&
    ((filters.includeAnswered&&brushedIds.has(getQuestionStateKey(q.id)))||(filters.includeUnanswered&&!brushedIds.has(getQuestionStateKey(q.id))))
  );
}
const stop=new Set('the a an of in is are was were which what who when where how that this it to for and or with by from not true false correct wrong answer question 以下 下列 关于 哪个 哪些 正确 错误 说法 属于 选项 答案 判断 不是 是否 主要 题目'.split(' '));
const terms=value=>{
  const out=new Set();
  for(const s of norm(value).match(/[\p{Script=Han}]+|[a-z][a-z0-9-]{1,}|\d{3,4}/gu)||[]){
    if(!/\p{Script=Han}/u.test(s)){if(!stop.has(s))out.add(s);continue;}
    const chars=Array.from(s);
    for(const n of [2,3])for(let i=0;i<=chars.length-n;i++){
      const t=chars.slice(i,i+n).join('');if(!stop.has(t))out.add(t);
    }
  }
  return out;
};
export function answerTexts(q){
  if(q.type==='fill'||q.type==='big')return options(q).length?options(q).map(String):[String(q.rawAnswer??'')];
  const raw=q.rawAnswer;
  const indices=Array.isArray(raw)?raw.map(Number):typeof raw==='string'&&/^[A-H\s,;]+$/i.test(raw)?(raw.match(/[A-H]/gi)||[]).map(x=>x.toUpperCase().charCodeAt(0)-65):[Number(raw)];
  return indices.map(i=>options(q)[i]).filter(x=>x!=null).map(String);
}
const keywords=q=>Array.isArray(q.memoryKeywords)?q.memoryKeywords.map(norm).filter(x=>x.length>=2&&!stop.has(x)):[];
const core=q=>terms([q.question,...answerTexts(q),...keywords(q)].join(' '));
// Exact two-character Chinese terms (e.g. 李济) can be meaningful; ignore generic judgment answers.
const specific=x=>!stop.has(x)&&!['对','错','是','否','yes','no','正确的','错误的','以上都是','以上都不是','以上皆是','以上皆非','以上选项均正确','all of the above','none of the above'].includes(x)&&(x.length>=3||/^\p{Script=Han}{2}$/u.test(x));
const distractors=q=>{const answers=answerTexts(q).map(norm);return options(q).map(norm).filter(x=>specific(x)&&!answers.includes(x));};
// Persist option content, not display letters, so later option reordering does not change the evidence.
export function wrongSelectionTexts(q,indices=[]){
  if(!['single','multiple'].includes(q?.type)||!Array.isArray(indices))return [];
  const wrong=new Set(distractors(q));
  return [...new Set(indices.filter(i=>Number.isInteger(i)&&i>=0).map(i=>options(q)[i]).filter(v=>wrong.has(norm(v))).map(String))];
}
function historicalSelections(questions,history){
  const byId=new Map(questions.map(q=>[q.id,q])),result=new Map(),seen=new Set();
  for(const h of Array.isArray(history)?history:[]){
    if(!h||h.action!=='answer'||(h.objectiveCorrect??h.isCorrect)!==false||!Number.isFinite(Date.parse(h.timestamp)))continue;
    const q=byId.get(h.questionId);
    if(!q||!['single','multiple'].includes(q.type))continue;
    const key=h.id?JSON.stringify([h.questionId,h.id]):JSON.stringify([h.questionId,h.timestamp,h.userAnswer]);
    if(seen.has(key))continue;
    seen.add(key);
    let selected;
    if(Array.isArray(h.wrongOptionTexts)){
      // Text snapshots survive option reordering; ignore options no longer incorrect.
      const wrong=new Set(distractors(q));
      selected=h.wrongOptionTexts.map(norm).filter(x=>wrong.has(x));
    }else{
      // Old records contain original indices encoded as letters. Never infer a wrong choice from a skipped or forgotten answer.
      if(h.questionTitle&&norm(h.questionTitle)!==norm(q.question))continue;
      if(typeof h.userAnswer!=='string'||!/^([A-Z]){1,26}$/.test(h.userAnswer))continue;
      const indices=[...h.userAnswer].map(x=>x.charCodeAt(0)-65);
      if(indices.some(i=>i>=options(q).length))continue;
      selected=wrongSelectionTexts(q,indices).map(norm);
    }
    if(!selected.length)continue;
    const entries=result.get(q.id)||[];
    entries.push({key,selected:new Set(selected)});
    result.set(q.id,entries);
  }
  return result;
}
export function recommendRelatedQuestions(current,questions,limit=5,{selectedIndices=[],brushedIds=new Set(),attemptHistory=[]}={}){

  if(!current?.id)return [];
  const pool=questions.filter(q=>q?.id&&q.id!==current.id);
  const sourceCore=core(current),sourceStem=terms(current.question),sourceAnswers=answerTexts(current).map(norm).filter(specific);
  const sourceWrong=distractors(current),sourceKeywords=keywords(current);
  // Selection indices refer to the original question, not shuffled display letters.
  const wrongSelections=wrongSelectionTexts(current,selectedIndices).map(norm);
  const historical=historicalSelections([current,...pool],attemptHistory);
  const sourceHistory=historical.get(current.id)||[];
  const docs=pool.map(q=>({q,core:core(q),stem:terms(q.question)}));
  const df=new Map();
  for(const {core:c} of docs)for(const t of c)if(sourceCore.has(t))df.set(t,(df.get(t)||0)+1);
  const weight=t=>1+Math.log((pool.length+1)/((df.get(t)||0)+1));
  const sum=set=>[...set].reduce((n,t)=>n+weight(t),0);
  const intersect=(a,b)=>[...a].filter(t=>b.has(t));
  const sourceWeight=sum(sourceCore)||1;
  return docs.map(({q,core:c,stem})=>{
    const common=intersect(sourceCore,c),sharedStem=intersect(sourceStem,stem);
    const targetAnswers=answerTexts(q).map(norm).filter(specific);
    const actualMatches=wrongSelections.filter(x=>targetAnswers.includes(x));
    const targetSet=new Set(targetAnswers),sourceSet=new Set(sourceAnswers);
    const forward=sourceHistory.filter(h=>[...h.selected].some(x=>targetSet.has(x)));
    const reverse=(historical.get(q.id)||[]).filter(h=>[...h.selected].some(x=>sourceSet.has(x)));
    const historicalCount=forward.length+reverse.length;
    const forwardNames=[...new Set(forward.flatMap(h=>[...h.selected].filter(x=>targetSet.has(x))))];
    const reverseNames=[...new Set(reverse.flatMap(h=>[...h.selected].filter(x=>sourceSet.has(x))))];
    const cross=sourceWrong.some(x=>targetAnswers.includes(x))||distractors(q).some(x=>sourceAnswers.includes(x));
    const sameAnswer=sourceAnswers.some(x=>targetAnswers.includes(x));
    const targetText=text(q);
    const sharedKeywords=sourceKeywords.filter(x=>targetText.includes(x)).slice(0,3);
    const similarity=common.reduce((n,t)=>n+weight(t),0)/Math.sqrt(sourceWeight*(sum(c)||1));
    const sameChapter=!!current.category&&current.category===q.category;
    const score=similarity*10+(cross?7:0)+(sameAnswer?3:0)+Math.min(sharedKeywords.length,3)*2+(sameChapter?0.25:0);
    const matched=actualMatches.length>0;
    const names=actualMatches.map(x=>options(current).find(v=>norm(v)===x)||x);
    const historicReason=[
      forwardNames.length?'本题曾错选「'+forwardNames.map(x=>options(current).find(v=>norm(v)===x)||x).join('、')+'」':null,
      reverseNames.length?'此题曾错选「'+reverseNames.map(x=>options(q).find(v=>norm(v)===x)||x).join('、')+'」':null,
    ].filter(Boolean).join('；');
    const evidence=matched||historicalCount>0;
    const reason=(matched?'你错选的「'+names.join('、')+'」是此题的正确答案之一':historicalCount?historicReason:cross?'正确答案与另一题干扰项重合':sharedKeywords.length?'共同关键词：'+sharedKeywords.join('、'):sameAnswer?'正确答案内容相近':sharedStem.length>=2?'题干知识点相近':'相关知识点')+(historicalCount?' · 累计混淆 '+historicalCount+' 次':'');
    return {question:q,score,reason,matched,historicalCount,previouslyAnswered:evidence&&brushedIds.has(getQuestionStateKey(q.id)),valid:evidence||cross||sameAnswer||sharedKeywords.length>0||(common.length>=2&&similarity>=0.12)};
  }).filter(x=>x.valid).sort((a,b)=>Number(b.matched)-Number(a.matched)||Number(b.historicalCount>0)-Number(a.historicalCount>0)||b.historicalCount-a.historicalCount||Number(b.previouslyAnswered)-Number(a.previouslyAnswered)||b.score-a.score||String(a.question.id).localeCompare(String(b.question.id))).slice(0,limit);
}

// Conservative, deterministic browse groups. Reuse the lexical features of
// related-question search, building an inverted index once per bank.
export function groupSimilarQuestions(questions){
  const docs=questions.map((q,index)=>{
    const stem=terms(q.question),features=new Set([...stem,...core(q)]);
    const exact=norm(q.question).replace(/[\s\p{P}]/gu,'');
    const knowledge=new Set(keywords(q).filter(specific));
    return {index,stem,features,exact,knowledge,category:norm(q.category),answers:new Set(answerTexts(q).map(norm).filter(specific)),wrong:new Set(distractors(q))};
  });
  const postings=new Map(),exactPostings=new Map();
  for(const d of docs){
    for(const t of d.features){if(!postings.has(t))postings.set(t,[]);postings.get(t).push(d.index);}
    if(d.exact){if(!exactPostings.has(d.exact))exactPostings.set(d.exact,[]);exactPostings.get(d.exact).push(d.index);}
  }
  const weight=t=>1+Math.log((docs.length+1)/((postings.get(t)?.length||0)+1));
  const sum=set=>[...set].reduce((n,t)=>n+weight(t),0);
  for(const d of docs)d.mass=sum(d.features)||1;
  const compare=(a,b)=>{
    if(a.exact&&a.exact===b.exact)return 10;
    let overlap=0,stemShared=0,stemMass=0;
    for(const t of a.features)if(b.features.has(t))overlap+=weight(t);
    for(const t of a.stem)if(b.stem.has(t)){stemShared++;stemMass+=weight(t);}
    const cosine=overlap/Math.sqrt(a.mass*b.mass);
    const sameAnswer=[...a.answers].some(t=>b.answers.has(t));
    const cross=[...a.answers].some(t=>b.wrong.has(t))||[...b.answers].some(t=>a.wrong.has(t));
    const sharedKnowledge=[...a.knowledge].filter(t=>b.knowledge.has(t)).length;
    const sameCategory=Boolean(a.category&&a.category===b.category);
    // Curated memory keywords can connect differently worded questions from the same
    // knowledge point. Require multiple shared keywords, or one plus strong stem overlap.
    if(sharedKnowledge>=2&&(sameCategory||stemShared>=1))return 0.5+Math.min(0.08,(sharedKnowledge-2)*0.02);
    if(sharedKnowledge>=1&&sameCategory&&stemShared>=2)return 0.48;
    if(stemShared<2||stemMass<3)return 0;
    if(cosine>=0.46)return cosine+(sameAnswer||cross?0.08:0);
    if(cosine>=0.30&&(sameAnswer||cross))return cosine+0.08;
    return 0;
  };
  const used=new Set(),groups=[],singles=[];
  for(const a of docs){
    if(used.has(a.index))continue;
    const candidates=new Set(exactPostings.get(a.exact)||[]);
    const rare=[...a.features].sort((x,y)=>postings.get(x).length-postings.get(y).length);
    // Bound common-term fanout; exact duplicates are never capped.
    for(const t of rare.slice(0,24)){
      const list=postings.get(t);
      if(list.length>Math.max(80,Math.ceil(docs.length*0.18)))continue;
      for(const i of list)candidates.add(i);
    }
    const ranked=[...candidates].filter(i=>i!==a.index&&!used.has(i)).map(i=>({i,score:compare(a,docs[i])})).filter(x=>x.score>0).sort((x,y)=>y.score-x.score||x.i-y.i);
    const members=[a.index];
    for(const {i,score} of ranked){
      // Prevent a chain of weak matches from growing into an unrelated group.
      if(score<10&&(members.length>=12||members.some(j=>!compare(docs[j],docs[i]))))continue;
      members.push(i);used.add(i);
    }
    used.add(a.index);
    if(members.length>1)groups.push(members.sort((x,y)=>x-y));
    else singles.push(a.index);
  }
  return [...groups,...singles.map(i=>[i])];
}

export function orderedSimilarQuestionGroups(questions){
  return groupSimilarQuestions(questions).sort((a,b)=>(a[0]??Infinity)-(b[0]??Infinity));
}

// Reorder only a study-session copy; source-bank order and stable question IDs remain untouched.
export function orderQuestionsBySimilarity(questions){
  const rows=Array.isArray(questions)?questions:[];
  return orderedSimilarQuestionGroups(rows).flatMap(group=>group.map(index=>rows[index]).filter(Boolean));
}

export function orderIdsBySimilarGroups(ids,groups){
  const allowed=new Set(ids),seen=new Set(),ordered=[];
  for(const group of Array.isArray(groups)?groups:[]){
    for(const id of Array.isArray(group)?group:[]){
      if(allowed.has(id)&&!seen.has(id)){ordered.push(id);seen.add(id);}
    }
  }
  for(const id of ids)if(!seen.has(id)){ordered.push(id);seen.add(id);}
  return ordered;
}
