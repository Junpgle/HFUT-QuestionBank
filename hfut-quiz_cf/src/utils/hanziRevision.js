// 2026-12-04 16:36 teacher revision. Keep retired history, normalize equivalent IDs.
export const HANZI_ALIASES=Object.freeze({
  "CQL-HANZI-253": "CQL-HANZI-251",
  "CQL-HANZI-9": "CQL-HANZI-255",
  "CQL-HANZI-265": "CQL-HANZI-102",
  "CQL-HANZI-257": "CQL-HANZI-252",
  "CQL-HANZI-262": "CQL-HANZI-123",
  "CQL-HANZI-256": "CQL-HANZI-144",
  // Verified by 12/02 audit: historical merges predating the immediate old bank.
  "CQL-HANZI-62": "CQL-HANZI-99",
  "CQL-HANZI-91": "CQL-HANZI-97",
  "CQL-HANZI-103": "CQL-HANZI-254"
});
export const HANZI_RETIRED=new Set([
  "CQL-HANZI-67",
  "CQL-HANZI-94",
  "CQL-HANZI-104",
  "CQL-HANZI-117",
  "CQL-HANZI-119",
  "CQL-HANZI-131",
  "CQL-HANZI-134",
  "CQL-HANZI-137",
  "CQL-HANZI-138",
  "CQL-HANZI-141",
  "CQL-HANZI-148",
  "CQL-HANZI-152",
  "CQL-HANZI-155",
  "CQL-HANZI-156",
  "CQL-HANZI-157",
  "CQL-HANZI-161",
  "CQL-HANZI-162",
  "CQL-HANZI-167",
  "CQL-HANZI-168",
  "CQL-HANZI-169",
  "CQL-HANZI-240",
  "CQL-HANZI-258",
  "CQL-HANZI-259",
  "CQL-HANZI-260",
  "CQL-HANZI-261",
  "CQL-HANZI-263",
  "CQL-HANZI-264",
  "CQL-HANZI-266",
  "CQL-HANZI-108" // legacy missing-image question cannot be mapped uniquely
]);
export const canonicalHanziId=id=>typeof id==='string'&&Object.hasOwn(HANZI_ALIASES,id)?HANZI_ALIASES[id]:id;
export const HANZI_CHANGES=Object.freeze([
  {
    "questionId": "CQL-HANZI-46",
    "question": "古代文献的记载和商代甲骨文的字形反映出的事实表明，早在（）我们的先民已拥有了初步的文字体系。",
    "oldAnswer": "A（夏代初年）",
    "newAnswer": "B（商代初年）",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-16",
    "question": "“反训”，是指一个字具有相反相对的两个义项。《书·泰誓》：“予有乱臣十人。”该句中的“乱”的意思是",
    "oldAnswer": "A（动乱）",
    "newAnswer": "D（治理）",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-99",
    "question": "“有马能行千里,有水能养鱼虾,有人不是你我,有土能种庄稼。”(字谜,打一汉字)请问在该段文字中,所运用的最典型的一种形貌修辞方法是\n这段文字所用的修辞方法主要是",
    "oldAnswer": "A（合形）",
    "newAnswer": "B（增笔）",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-252",
    "question": "世界上最古老的四大自源文字中，唯一沿用至今的文字是",
    "oldAnswer": "C（甲骨文）",
    "newAnswer": "C（汉字）",
    "optionChanged": true,
    "answerChanged": true,
    "primary": false,
    "legacyQuestionId": "CQL-HANZI-257"
  },
  {
    "questionId": "CQL-HANZI-142",
    "question": "汉字的作用主要有",
    "oldAnswer": "ABE（记录语言，使我们的语言具有了超越时空的作用；使我们思维更加发达，变得更加聪明；利于维护我们国家的统一）",
    "newAnswer": "ABCDE（记录语言，使我们的语言具有了超越时空的作用；使我们思维更加发达，变得更加聪明；使我们能够从容地审视和整理语言的规则，使汉语言更加完善；为我国科学文化的建立和发展准备了必要条件；有利于维护我们国家的统一）",
    "optionChanged": true,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-140",
    "question": "下列各项对应正确的有",
    "oldAnswer": "ACDE（日、月、水、火 象形；武、信、从、林 会意；江、河、固、阀 形声；北、令、考、老 假借）",
    "newAnswer": "ACD（日、月、水、火    象形；武、信、从、林    会意；江、河、固、阀    形声）",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  },
  {
    "questionId": "CQL-HANZI-144",
    "question": "联边的作用主要有",
    "oldAnswer": "ABDE（具有以形示意功能；具有情景再现功能；能激发联想，有利于作品的有效传播；有利于强化诉求，营造氛围）",
    "newAnswer": "ABCDE（联边具有以形示意的作用；联边具有情景再现的功能；联边能激发人们的联想，；有利于营造氛围；有利于强化诉求）",
    "optionChanged": true,
    "answerChanged": true,
    "primary": false,
    "legacyQuestionId": "CQL-HANZI-256"
  },
  {
    "questionId": "CQL-HANZI-212",
    "question": "汉字中的象思维就是形象思维。",
    "oldAnswer": "错误",
    "newAnswer": "正确",
    "optionChanged": false,
    "answerChanged": true,
    "primary": true
  }
]);
export const HANZI_CHANGE_BY_ID=Object.freeze(Object.fromEntries(HANZI_CHANGES.map(x=>[x.questionId,x])));
export const HANZI_REVISION='2026-12-04 16:36';
export const activeHanziId=id=>!HANZI_RETIRED.has(canonicalHanziId(id));
export const hanziHistoryRevision=id=>String(id||'').startsWith('CQL-HANZI-')?{bankRevision:HANZI_REVISION}:{};
export const HANZI_REVISION_AT=Date.parse('2026-12-04T16:36:00+08:00');
export function hanziSeen(id,brushed,history,memorized,mastered,learningEvents=[],card){
  const change=HANZI_CHANGE_BY_ID[id];
  if(!change)return false;
  const entries=(history||[]).filter(h=>canonicalHanziId(h?.questionId)===id);
  const events=(learningEvents||[]).filter(e=>(e.kind==='intro'||e.kind==='rate')&&canonicalHanziId(e.questionId)===id);
  if(change.legacyQuestionId){
    // Same canonical ID is NOT evidence of exposure to the conflicting old answer.
    const old=change.legacyQuestionId;
    return entries.some(h=>h.bankRevision!==HANZI_REVISION&&(h.questionId===old||h.hanziLegacyQuestionId===old))
      ||events.some(e=>e.questionId===old)
      ||(card?.hanziLegacyQuestionIds||[]).includes(old)
      ||[brushed,memorized,mastered].some(set=>set?.has(old));
  }
  if(events.some(e=>e.at<HANZI_REVISION_AT)||card?.firstSeen<HANZI_REVISION_AT)return true;
  if(entries.length)return entries.some(h=>h.bankRevision!==HANZI_REVISION);
  return [brushed,memorized,mastered].some(set=>set?.has(id));
}
export function migrateHanziHistoryEntry(h){
  if(!h?.questionId)return h;
  const id=canonicalHanziId(h.questionId);
  return {...h,questionId:id,...(id!==h.questionId?{hanziLegacyQuestionId:h.hanziLegacyQuestionId||h.questionId}:{})};
}
export const migrateHanziHistory=history=>(Array.isArray(history)?history:[]).map(migrateHanziHistoryEntry);
export function migrateHanziNotes(notes={}){const out={};for(const [raw,value] of Object.entries(notes||{})){const id=canonicalHanziId(raw);out[id]=Array.isArray(value)?[...(Array.isArray(out[id])?out[id]:[]),...value]:out[id]??value;}return out;}
