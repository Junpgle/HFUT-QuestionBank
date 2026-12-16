export const getSubjectById = (subjects, subjectId) => {
  if (!subjectId) return null;
  return subjects.find((s) => s.id === subjectId) || null;
};

const CHINESE_NUMBER_DIGITS = {零:0,〇:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
const CHINESE_NUMBER_UNITS = {十:10,百:100,千:1000};

function parseChapterNumber(value) {
  if (/^\\d+$/.test(value)) return Number(value);
  let total = 0;
  let digit = 0;
  for (const char of value) {
    if (Object.hasOwn(CHINESE_NUMBER_DIGITS, char)) {
      digit = CHINESE_NUMBER_DIGITS[char];
    } else if (CHINESE_NUMBER_UNITS[char]) {
      const unit = CHINESE_NUMBER_UNITS[char];
      total += (digit || (unit === 10 ? 1 : 0)) * unit;
      digit = 0;
    } else {
      return null;
    }
  }
  return total + digit;
}

function getChapterSortKey(chapter) {
  const name = String(chapter?.name || '').trim().replace(/\\s+/g, '');
  if (/^(综合练习|全部章节|全部题目)$/.test(name)) return [0, 0];
  if (/^(导论|绪论|前言|序章)/.test(name)) return [1, 0];

  const numberedChapter = name.match(/^第([零〇一二两三四五六七八九十百千\\d]+)章/);
  if (numberedChapter) {
    const number = parseChapterNumber(numberedChapter[1]);
    if (number !== null) return [2, number];
  }

  const numberedLabel = name.match(/^(?:章节|chapter)(\\d+)/i);
  if (numberedLabel) return [2, Number(numberedLabel[1])];

  if (/^(结语|结束语|结论|后记)/.test(name)) return [4, 0];
  return [3, 0];
}

function sortChapterOptions(chapters) {
  return chapters
    .map((chapter, index) => ({chapter, index, key: getChapterSortKey(chapter)}))
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.index - b.index)
    .map(({chapter}) => chapter);
}

export const getSubjectChapterOptions = (subject, privateBankSummary) => {
  if (!subject) return [];
  // The authorized Worker is authoritative, including when the bank opens offline.
  if (subject.privateBank && subject.bankId && privateBankSummary?.bankId === subject.bankId && Array.isArray(privateBankSummary.chapters)) {
    return sortChapterOptions(privateBankSummary.chapters.map(({id, name, count}) => ({id, name, count})));
  }
  if (Array.isArray(subject.lectures)) {
    return sortChapterOptions(subject.lectures.map((x) => ({ id: x.id, name: x.name })));
  }
  if (Array.isArray(subject.chapters)) {
    return sortChapterOptions(subject.chapters.map((x) => ({ id: x.id, name: x.name })));
  }
  return [];
};
