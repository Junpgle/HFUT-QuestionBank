import {innovationReviewNotes} from '../data/innovationReviewNotes.js';
import {withMemoryKeywords} from './deriveMemoryKeywords.js';

const stemKey=s=>String(s??'').normalize('NFKC').replace(/\s+/g,'').trim();
export function innovationReviewStatus(q) {
  const entry=innovationReviewNotes[q?.id];
  if(!entry)return 'none';
  if(entry.review)return 'review';
  if(stemKey(q.question)!==stemKey(entry.stem))return 'stem-mismatch';
  const actual=(q.rawAnswer||[]).map(i=>String.fromCharCode(65+i)).sort().join('');
  if(!actual||entry.answer&&actual!==entry.answer)return 'answer-mismatch';
  return 'matched';
}
export function withInnovationReview(q){
  const status=innovationReviewStatus(q);
  if(status!=='matched')return withMemoryKeywords(q,'innovation',q.memoryKeywords);
  const note=innovationReviewNotes[q.id].note;
  const original=String(q.explanation||'').trim();
  const explanation=original.includes(note)?original:(!original||original==='暂无解析')?note:original+'\n\n**考点补充：** '+note;
  return withMemoryKeywords({...q,explanation},'innovation');
}
