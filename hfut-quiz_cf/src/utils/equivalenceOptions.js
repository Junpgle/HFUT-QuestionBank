// 等价重复题：选项顺序或文字可能不同。对错结果按语义共享，展示所选答案时按选项文本与正确/错误角色匹配，
// 不能把源题的选项下标直接当成目标题的同一下标（如 OLD-99-263/OLD-99-264 的 A/B 对调）。
const normalizeOptionText = (value) => String(value ?? '')
  .normalize('NFKC')
  .toLowerCase()
  .replace(/[\s\u3000]+/g, '')
  .replace(/[，。、；：？！,.;:?!（）()“”"'‘’《》【】[\]—·-]/g, '');

const bigramSet = (text) => {
  const chars = Array.from(text);
  if (chars.length < 2) return new Set(chars);
  const out = new Set();
  for (let i = 0; i < chars.length - 1; i += 1) out.add(chars[i] + chars[i + 1]);
  return out;
};

const textSimilarity = (a, b) => {
  const left = normalizeOptionText(a);
  const right = normalizeOptionText(b);
  if (!left && !right) return 1;
  if (!left || !right) return 0;
  if (left === right) return 1;
  const x = bigramSet(left);
  const y = bigramSet(right);
  let common = 0;
  for (const item of x) if (y.has(item)) common += 1;
  const dice = (2 * common) / Math.max(1, x.size + y.size);
  const lengthRatio = Math.min(left.length, right.length) / Math.max(left.length, right.length);
  return dice * 0.85 + lengthRatio * 0.15;
};

const toIndices = (value, optionCount = Infinity) => {
  let raw = [];
  if (Array.isArray(value)) raw = value;
  else if (value instanceof Set) raw = [...value];
  else if (typeof value === 'number') raw = [value];
  else if (typeof value === 'string') {
    const letters = value.toUpperCase().match(/[A-H]/g);
    if (letters?.length) raw = letters.map((ch) => ch.charCodeAt(0) - 65);
    else raw = value.split(/[^0-9]+/).map(Number).filter(Number.isInteger);
  }
  return [...new Set(raw.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < optionCount))].sort((a, b) => a - b);
};

export const getQuestionAnswerIndices = (question) => {
  const options = Array.isArray(question?.options) ? question.options : [];
  return toIndices(question?.rawAnswer ?? [], options.length);
};

// 生成源题选项 -> 目标题选项的一一映射，优先选项文本相似度并同时约束正确/错误角色。
export const buildEquivalentOptionMap = (sourceQuestion, targetQuestion) => {
  const sourceOptions = Array.isArray(sourceQuestion?.options) ? sourceQuestion.options : [];
  const targetOptions = Array.isArray(targetQuestion?.options) ? targetQuestion.options : [];
  const count = sourceOptions.length;
  if (!count || !targetOptions.length) return [];
  const rawSource = sourceOptions.map((text) => String(text ?? ''));
  const rawTarget = targetOptions.map((text) => String(text ?? ''));
  const sameTexts = count === targetOptions.length
    && rawSource.every((text, index) => text === rawTarget[index]);
  if (sameTexts) return sourceOptions.map((_, index) => index);

  const sourceCorrect = new Set(getQuestionAnswerIndices(sourceQuestion));
  const targetCorrect = new Set(getQuestionAnswerIndices(targetQuestion));
  const score = (i, j) => {
    const sourceCorrectFlag = sourceCorrect.has(i);
    const targetCorrectFlag = targetCorrect.has(j);
    const exact = normalizeOptionText(rawSource[i]) === normalizeOptionText(rawTarget[j]);
    let value = textSimilarity(rawSource[i], rawTarget[j]) * 10;
    value += sourceCorrectFlag === targetCorrectFlag ? 3 : -4;
    if (exact && rawSource[i].trim()) value += 4;
    if (sourceCorrectFlag && targetCorrectFlag) value += 2;
    if (!sourceCorrectFlag && !targetCorrectFlag) value += 0.5;
    return value;
  };
  const targetCount = targetOptions.length;
  if (count <= 6 && targetCount <= 6) {
    // 题量很小，穷举排列得到全局最优的一一映射；目标选项更多时允许部分源选项不映射。
    const used = new Array(targetCount).fill(false);
    let bestScore = -Infinity;
    const best = new Array(count).fill(null);
    const current = new Array(count).fill(null);
    const visit = (index, total) => {
      if (index === count) {
        if (total > bestScore) {
          bestScore = total;
          for (let k = 0; k < count; k += 1) best[k] = current[k];
        }
        return;
      }
      for (let j = 0; j < targetCount; j += 1) {
        if (used[j]) continue;
        used[j] = true;
        current[index] = j;
        visit(index + 1, total + score(index, j));
        used[j] = false;
      }
      // 目标选项少于源选项时允许跳过当前源选项。
      if (targetCount < count) {
        current[index] = null;
        visit(index + 1, total - 5);
      }
    };
    visit(0, 0);
    return best.map((value) => (Number.isInteger(value) ? value : -1));
  }
  const used = new Set();
  const pairs = [];
  for (let i = 0; i < count; i += 1) {
    for (let j = 0; j < targetCount; j += 1) pairs.push({i, j, value: score(i, j)});
  }
  pairs.sort((a, b) => b.value - a.value || a.i - b.i || a.j - b.j);
  const map = new Array(count).fill(-1);
  for (const pair of pairs) {
    if (map[pair.i] !== -1 || used.has(pair.j)) continue;
    map[pair.i] = pair.j;
    used.add(pair.j);
  }
  return map;
};

// 将源题的选择映射为目标题的选择。答对时直接落在目标题正确答案（结果语义一致）；
// 答错时按选项文本/角色映射所选错误项，绝不直接复用错误下标。
export const mapEquivalentSelection = (sourceQuestion, targetQuestion, selectedIndices = [], { isCorrect = false } = {}) => {
  const targetOptions = Array.isArray(targetQuestion?.options) ? targetQuestion.options : [];
  if (!targetOptions.length) return [];
  const selected = toIndices(selectedIndices, Array.isArray(sourceQuestion?.options) ? sourceQuestion.options.length : Infinity);
  if (isCorrect) {
    const targetCorrect = getQuestionAnswerIndices(targetQuestion);
    if (targetCorrect.length) return targetCorrect;
  }
  if (!selected.length) return [];
  const map = buildEquivalentOptionMap(sourceQuestion, targetQuestion);
  return [...new Set(selected.map((index) => map[index]).filter((index) => Number.isInteger(index) && index >= 0 && index < targetOptions.length))].sort((a, b) => a - b);
};
