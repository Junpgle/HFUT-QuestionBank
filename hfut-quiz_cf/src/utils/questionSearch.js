// Shared by the dashboard and in-session comparison. Search never mutates the bank.
const norm=value=>String(value??'').normalize('NFKC').toLowerCase().trim();
const options=q=>Array.isArray(q.options)?q.options:[];
const text=q=>[q.question,...options(q),q.explanation].map(norm).join('\n');
export function matchingOptions(q,keyword){
  const term=norm(keyword);
  return term?options(q).filter(option=>norm(option).includes(term)):[];
}
export const defaultSearchFilters=()=>({lectureId:0,type:'all',includeAnswered:true,includeUnanswered:true,onlyFavorites:false});
export function searchQuestionBank(questions,keyword,filters=defaultSearchFilters(),brushedIds=new Set(),favoriteIds=new Set()){
  const term=norm(keyword);
  if(!term&&!filters.onlyFavorites)return [];
  return questions.filter(q=>
    (!term||text(q).includes(term))&&
    (!filters.lectureId||Number(q.lectureId)===Number(filters.lectureId))&&
    (filters.type==='all'||q.type===filters.type)&&
    (!filters.onlyFavorites||favoriteIds.has(q.id))&&
    ((filters.includeAnswered&&brushedIds.has(q.id))||(filters.includeUnanswered&&!brushedIds.has(q.id)))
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
const distractors=q=>options(q).map(norm).filter(x=>x.length>=3&&!stop.has(x)&&!answerTexts(q).map(norm).includes(x));
export function recommendRelatedQuestions(current,questions,limit=5){
  if(!current?.id)return [];
  const pool=questions.filter(q=>q?.id&&q.id!==current.id);
  const sourceCore=core(current),sourceStem=terms(current.question),sourceAnswers=answerTexts(current).map(norm).filter(x=>x.length>=3&&!stop.has(x));
  const sourceWrong=distractors(current),sourceKeywords=keywords(current);
  const docs=pool.map(q=>({q,core:core(q),stem:terms(q.question)}));
  const df=new Map();
  for(const {core:c} of docs)for(const t of c)if(sourceCore.has(t))df.set(t,(df.get(t)||0)+1);
  const weight=t=>1+Math.log((pool.length+1)/((df.get(t)||0)+1));
  const sum=set=>[...set].reduce((n,t)=>n+weight(t),0);
  const intersect=(a,b)=>[...a].filter(t=>b.has(t));
  const sourceWeight=sum(sourceCore)||1;
  return docs.map(({q,core:c,stem})=>{
    const common=intersect(sourceCore,c),sharedStem=intersect(sourceStem,stem);
    const targetAnswers=answerTexts(q).map(norm).filter(x=>x.length>=3&&!stop.has(x));
    const cross=sourceWrong.some(x=>targetAnswers.includes(x))||distractors(q).some(x=>sourceAnswers.includes(x));
    const sameAnswer=sourceAnswers.some(x=>targetAnswers.includes(x));
    const targetText=text(q);
    const sharedKeywords=sourceKeywords.filter(x=>targetText.includes(x)).slice(0,3);
    const similarity=common.reduce((n,t)=>n+weight(t),0)/Math.sqrt(sourceWeight*(sum(c)||1));
    const sameChapter=!!current.category&&current.category===q.category;
    const score=similarity*10+(cross?7:0)+(sameAnswer?3:0)+Math.min(sharedKeywords.length,3)*2+(sameChapter?0.25:0);
    const reason=cross?'正确答案与另一题干扰项重合':sharedKeywords.length?'共同关键词：'+sharedKeywords.join('、'):sameAnswer?'正确答案内容相近':sharedStem.length>=2?'题干知识点相近':'相关知识点';
    return {question:q,score,reason,valid:cross||sameAnswer||sharedKeywords.length>0||(common.length>=2&&similarity>=0.12)};
  }).filter(x=>x.valid).sort((a,b)=>b.score-a.score||String(a.question.id).localeCompare(String(b.question.id))).slice(0,limit);
}
