import { withMemoryKeywords } from './deriveMemoryKeywords.js';

// ID 为导出顺序中的稳定标识；新增题目请使用未占用的 ID，不重排旧题。
export const MICROFILM_SUBJECT_ID = 'microfilm';
export const MICROFILM_CHAPTERS = [{ id: 1, name: '全部题目' }];
export function parseMicrofilmBank(data) {
  if (!Array.isArray(data) || !data.length) throw Error('微电影题库格式不正确');
  const ids = new Set();
  return { 1: data.map(q => {
    const fail = reason => { throw Error('微电影题库 '+(q?.id || '未知题号')+'：'+reason); };
    if (!q || !/^MICROFILM-[1-9]\d*$/.test(q.id || '') || ids.has(q.id)) fail('ID 无效或重复');
    ids.add(q.id);
    if (typeof q.question !== 'string' || !q.question.trim() || !['single','multiple','judgment','fill','big'].includes(q.type)) fail('题干或题型无效');
    let options, rawAnswer;
    if (q.type === 'judgment') {
      if (typeof q.answer !== 'boolean') fail('判断题答案必须为布尔值');
      options = ['正确','错误']; rawAnswer = [q.answer ? 0 : 1];
    } else if (q.type === 'fill' || q.type === 'big') {
      if (typeof q.answer !== 'string' || !q.answer.trim()) fail('缺少参考答案');
      options = [q.answer]; rawAnswer = [0];
    } else {
      if (!Array.isArray(q.options) || !q.options.length || q.options.some(o => typeof o !== 'string' || !o.trim())) fail('选项无效');
      if (!Array.isArray(q.answer) || !q.answer.length || new Set(q.answer).size !== q.answer.length || q.answer.some(a => !Number.isInteger(a) || a < 0 || a >= q.options.length) || (q.type === 'single' && q.answer.length !== 1)) fail('答案下标无效');
      options = [...q.options]; rawAnswer = [...q.answer];
    }
    return withMemoryKeywords({
      id:q.id, type:q.type, question:q.question, options, rawAnswer,
      explanation:typeof q.explanation==='string' && q.explanation.trim() ? q.explanation : '暂无解析',
      explanationCorrection:q.explanationCorrection, category:MICROFILM_CHAPTERS[0].name,
      lectureId:1, source:'学习通·学生自测'
    }, MICROFILM_SUBJECT_ID, q.explanationCorrection ? undefined : q.memoryKeywords);
  }) };
}
