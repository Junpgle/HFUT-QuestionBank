import {BANK_CACHE_VERSION} from '../config/quizConfig.js';
import {withMemoryKeywords} from './deriveMemoryKeywords.js';
import {withInnovationDuplicateMetadata} from './innovationDuplicates.js';

const chapters = ['1','2','3','4','5','6','7','99'];

export function isInnovationBank(bank) {
  if (!bank || typeof bank !== 'object' || Array.isArray(bank)) return false;
  const ids = new Set();
  return Object.keys(bank).length === chapters.length && chapters.every(chapter =>
    Array.isArray(bank[chapter]) && bank[chapter].length > 0 && bank[chapter].every(q => {
      if (!q || typeof q.id !== 'string' || ids.has(q.id) ||
          !(chapter === '99' ? /^OLD-99-\d+$/.test(q.id) : new RegExp('^L'+chapter+'-\\d+$').test(q.id)) ||
          String(q.lectureId) !== chapter || typeof q.question !== 'string' || !q.question.trim() ||
          !['single','multiple','judgment','fill','big'].includes(q.type) ||
          !Array.isArray(q.options) || !q.options.length || !Array.isArray(q.rawAnswer) ||
          !q.rawAnswer.every(i => Number.isInteger(i) && i >= 0 && i < q.options.length) ||
          typeof q.explanation !== 'string' || !q.explanation.trim() || q.explanation === '暂无解析' ||
          typeof q.explanationSource !== 'string') return false;
      ids.add(q.id);
      return true;
    })
  );
}

export function parseInnovationJson(bank) {
  if (!isInnovationBank(bank)) throw new Error('创新创业题库结构不完整或题目 ID 无效');
  return withInnovationDuplicateMetadata(Object.fromEntries(chapters.map(chapter => [chapter,
    bank[chapter].map(q => withMemoryKeywords(q, 'innovation', q.memoryKeywords))
  ])));
}

export async function loadInnovationBank(options) {
  const response = await fetch('/innovation.json?revision='+BANK_CACHE_VERSION, options);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseInnovationJson(await response.json());
}
