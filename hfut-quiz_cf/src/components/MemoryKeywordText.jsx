import {splitMemoryKeywords} from '../utils/memoryKeywords.js';

export const memoryKeywordClass='rounded-sm bg-amber-100/90 text-amber-950 font-semibold box-decoration-clone px-0.5 dark:bg-amber-900/55 dark:text-amber-100';

export function MemoryKeywordText({text,keywords}){
  if(!keywords?.length)return text;
  return splitMemoryKeywords(text,keywords).map((part,i)=>part.highlight?<mark key={i} data-memory-keyword className={memoryKeywordClass}>{part.text}</mark>:part.text);
}
