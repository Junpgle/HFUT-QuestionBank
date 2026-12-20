// Shared, versioned correction payload. Legacy queue rows remain plain explanation text.
// The marker contains angle brackets, which the legacy public-text validator rejects.
export const CORRECTION_PREFIX='<qbank-correction-v2>';
export const CORRECTION_TYPES={answer:'答案勘误',explanation:'解析勘误',both:'答案及解析勘误',question:'题干及选项勘误'};
export const isObjective=type=>['single','multiple','judgment'].includes(type);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const validText=(x,max)=>typeof x==='string'&&x.length<=max&&!!x.trim();
// eslint-disable-next-line no-control-regex
export const publicCorrectionText=s=>!/[<>@\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s)&&!/(https?:\/\/|www\.|\/\/|!\[|\]\(|\[[^\]\n]*\]:|\b1[3-9]\d{9}\b)/i.test(s);
const changedText=(x,max)=>validText(x,max)&&publicCorrectionText(x);
const sort=a=>[...a].sort((a,b)=>a-b);
export function validIndices(a,type,n){
 return Array.isArray(a)&&a.length>0&&a.length<=n&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n)&&new Set(a).size===a.length&&(type==='multiple'||a.length===1);
}
export function correctionSnapshot(q){
 return {type:q.type,options:Array.isArray(q.options)?q.options.map(x=>String(x)):[],answer:Array.isArray(q.rawAnswer)?sort(q.rawAnswer):[]};
}
export function validateTypedCorrection(input,stem,original){
 if(!object(input)||typeof input.kind!=='string'||!Object.hasOwn(CORRECTION_TYPES,input.kind)||!object(input.baseline)||!object(input.changes))return null;
 const {kind,baseline:b,changes:c}=input;
 if(!['single','multiple','judgment','fill','big'].includes(b.type)||!Array.isArray(b.options)||!b.options.length||b.options.length>32||b.options.some(x=>typeof x!=='string'||x.length>12000)||!validIndices(b.answer,b.type,b.options.length))return null;
 if(!isObjective(b.type)&&(b.options.length!==1||b.answer[0]!==0))return null;
 const baseline={type:b.type,options:b.options,answer:sort(b.answer)},changes={};
 const allowed=kind==='answer'?['answer']:kind==='explanation'?['explanation']:kind==='both'?['answer','explanation']:['stem','options'];
 if(Object.keys(c).some(k=>!allowed.includes(k)))return null;
 if(kind==='answer'||kind==='both'){
  if(isObjective(b.type)){
   if(!validIndices(c.answer,b.type,b.options.length)||same(sort(c.answer),baseline.answer))return null;
   changes.answer=sort(c.answer);
  }else{
   if(!changedText(c.answer,12000)||c.answer.trim()===b.options[0].trim())return null;
   changes.answer=c.answer.trim();
  }
 }
 if(kind==='explanation'||kind==='both'){
  if(!changedText(c.explanation,5000)||c.explanation.trim()===original)return null;
  changes.explanation=c.explanation.trim();
 }
 if(kind==='question'){
  if(Object.hasOwn(c,'stem')){
   if(!changedText(c.stem,8000)||c.stem.trim()===stem)return null;
   changes.stem=c.stem.trim();
  }
  if(Object.hasOwn(c,'options')){
   if(!['single','multiple'].includes(b.type)||!Array.isArray(c.options)||c.options.length!==b.options.length||same(c.options,b.options))return null;
   if(c.options.some((x,i)=>x!==b.options[i]&&!changedText(x,4000)))return null;
   const options=c.options.map((x,i)=>x===b.options[i]?x:x.trim());
   if(same(options,b.options)||new Set(options.map(x=>x.normalize('NFKC').replace(/\s+/g,'').toLowerCase())).size!==options.length)return null;
   // Keep index semantics: do not allow moving an unchanged option to another index.
   if(options.some((x,i)=>x!==b.options[i]&&b.options.includes(x)))return null;
   changes.options=options;
  }
  if(!Object.keys(changes).length)return null;
 }
 return {kind,baseline,changes};
}
export const encodeCorrection=x=>CORRECTION_PREFIX+JSON.stringify(x);
export function decodeCorrection(s){
 if(typeof s!=='string'||!s.startsWith(CORRECTION_PREFIX))return null;
 return JSON.parse(s.slice(CORRECTION_PREFIX.length));
}
export function correctionKind(s){
 try{return decodeCorrection(s)?.kind||'explanation';}catch{return 'explanation';}
}
