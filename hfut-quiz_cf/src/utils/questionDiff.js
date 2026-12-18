// 题目对比差异高亮工具：纯函数计算两道题在题干、选项与参考答案上的文本差异。
const norm = value => String(value ?? '').normalize('NFKC').toLowerCase().trim();

export function tokenizeForDiff(text) {
  return String(text ?? '').match(/[A-Za-z0-9]+|\s+|[\s\S]/gu) || [];
}

function isWhitespaceToken(token) {
  return /^\s+$/u.test(token);
}

function nonSpaceCharCount(tokens, matchedFlags = null) {
  let count = 0;
  for (let i = 0; i < tokens.length; i++) {
    if (matchedFlags && !matchedFlags[i]) continue;
    if (!isWhitespaceToken(tokens[i])) count += tokens[i].length;
  }
  return count;
}

function computeLcsMatchedA(aNorm, bNorm) {
  const m = aNorm.length;
  const n = bNorm.length;
  const cols = n + 1;
  const dp = new Int32Array((m + 1) * cols);

  for (let i = 1; i <= m; i++) {
    const rowOffset = i * cols;
    const prevRowOffset = (i - 1) * cols;
    const ai = aNorm[i - 1];
    for (let j = 1; j <= n; j++) {
      if (ai === bNorm[j - 1]) {
        dp[rowOffset + j] = dp[prevRowOffset + j - 1] + 1;
      } else {
        const up = dp[prevRowOffset + j];
        const left = dp[rowOffset + j - 1];
        dp[rowOffset + j] = up >= left ? up : left;
      }
    }
  }

  const matchedA = new Uint8Array(m);
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (aNorm[i - 1] === bNorm[j - 1]) {
      matchedA[i - 1] = 1;
      i--;
      j--;
    } else if (dp[(i - 1) * cols + j] >= dp[i * cols + (j - 1)]) {
      i--;
    } else {
      j--;
    }
  }
  return matchedA;
}

function mergeSegments(items) {
  const merged = [];
  for (const item of items) {
    if (!item.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.diff === item.diff) {
      prev.text += item.text;
    } else {
      merged.push({ text: item.text, diff: item.diff });
    }
  }
  return merged;
}

export function diffTextSegments(source, target, options = {}) {
  const {
    minSharedChars = 4,
    minSharedRatio = 0.25,
    fallbackFullDiff = false,
    maxMatrixCells = 250000,
  } = options;

  const aText = String(source ?? '');
  const bText = String(target ?? '');
  if (!aText) return { segments: [], hasDiff: false, comparable: false };
  if (!bText) {
    return fallbackFullDiff
      ? { segments: [{ text: aText, diff: true }], hasDiff: true, comparable: true }
      : { segments: [{ text: aText, diff: false }], hasDiff: false, comparable: false };
  }
  if (norm(aText) === norm(bText)) {
    return { segments: [{ text: aText, diff: false }], hasDiff: false, comparable: true };
  }

  const aTokens = tokenizeForDiff(aText);
  const bTokens = tokenizeForDiff(bText);
  if (aTokens.length * bTokens.length > maxMatrixCells) {
    return fallbackFullDiff
      ? { segments: [{ text: aText, diff: true }], hasDiff: true, comparable: true }
      : { segments: [{ text: aText, diff: false }], hasDiff: false, comparable: false };
  }

  const aNorm = aTokens.map(token => token.normalize('NFKC').toLowerCase());
  const bNorm = bTokens.map(token => token.normalize('NFKC').toLowerCase());
  const matchedA = computeLcsMatchedA(aNorm, bNorm);

  const sharedChars = nonSpaceCharCount(aTokens, matchedA);
  const maxNonSpace = Math.max(nonSpaceCharCount(aTokens), nonSpaceCharCount(bTokens), 1);
  const sharedRatio = sharedChars / maxNonSpace;

  if (sharedChars < minSharedChars || sharedRatio < minSharedRatio) {
    return fallbackFullDiff
      ? { segments: [{ text: aText, diff: true }], hasDiff: true, comparable: true }
      : { segments: [{ text: aText, diff: false }], hasDiff: false, comparable: false };
  }

  const rawSegments = aTokens.map((token, idx) => ({
    text: token,
    diff: !matchedA[idx],
  }));
  const segments = mergeSegments(rawSegments);
  return {
    segments,
    hasDiff: segments.some(part => part.diff),
    comparable: true,
  };
}

function overlapSimilarity(aText, bText) {
  const aTokens = tokenizeForDiff(aText);
  const bTokens = tokenizeForDiff(bText);
  if (!aTokens.length || !bTokens.length || aTokens.length * bTokens.length > 50000) return 0;
  const aNorm = aTokens.map(token => token.normalize('NFKC').toLowerCase());
  const bNorm = bTokens.map(token => token.normalize('NFKC').toLowerCase());
  const matchedA = computeLcsMatchedA(aNorm, bNorm);
  const shared = nonSpaceCharCount(aTokens, matchedA);
  const maxChars = Math.max(nonSpaceCharCount(aTokens), nonSpaceCharCount(bTokens), 1);
  return shared / maxChars;
}

export function diffOptionList(sourceOptions = [], targetOptions = [], { allowFullDiff = false } = {}) {
  const targets = Array.isArray(targetOptions) ? targetOptions.map(item => String(item ?? '')) : [];
  const targetNormSet = new Set(targets.map(norm).filter(Boolean));

  return (Array.isArray(sourceOptions) ? sourceOptions : []).map(rawOpt => {
    const opt = String(rawOpt ?? '');
    const optNorm = norm(opt);
    if (!optNorm) return { segments: [{ text: opt, diff: false }], hasDiff: false, comparable: false };
    if (targetNormSet.has(optNorm)) {
      return { segments: [{ text: opt, diff: false }], hasDiff: false, comparable: true };
    }

    let bestTarget = null;
    let bestScore = 0;
    for (const candidate of targets) {
      const score = overlapSimilarity(opt, candidate);
      if (score > bestScore) {
        bestScore = score;
        bestTarget = candidate;
      }
    }

    if (bestTarget && bestScore >= 0.45) {
      return diffTextSegments(opt, bestTarget, {
        minSharedChars: 2,
        minSharedRatio: 0.4,
        fallbackFullDiff: allowFullDiff,
      });
    }

    return allowFullDiff
      ? { segments: [{ text: opt, diff: true }], hasDiff: true, comparable: true }
      : { segments: [{ text: opt, diff: false }], hasDiff: false, comparable: false };
  });
}

function hasAnyOptionOverlap(optionsA, optionsB) {
  const setB = new Set((optionsB || []).map(norm).filter(Boolean));
  for (const opt of optionsA || []) {
    const key = norm(opt);
    if (key && setB.has(key)) return true;
  }
  return false;
}

export function diffQuestionPair(current, other, formatAnswer = null) {
  if (!current || !other || current.id === other.id) {
    return {
      stemA: null,
      stemB: null,
      optionsA: [],
      optionsB: [],
      answerA: null,
      answerB: null,
      hasAnyDiff: false,
    };
  }

  const stemA = diffTextSegments(current.question, other.question);
  const stemB = diffTextSegments(other.question, current.question);

  const isChoiceA = current.type !== 'fill' && current.type !== 'big';
  const isChoiceB = other.type !== 'fill' && other.type !== 'big';
  const sharedOptions = isChoiceA && isChoiceB && hasAnyOptionOverlap(current.options, other.options);
  const allowFullDiff = stemA.comparable || sharedOptions;

  const optionsA = isChoiceA && isChoiceB
    ? diffOptionList(current.options, other.options, { allowFullDiff })
    : [];
  const optionsB = isChoiceA && isChoiceB
    ? diffOptionList(other.options, current.options, { allowFullDiff })
    : [];

  let answerA = null;
  let answerB = null;
  if (typeof formatAnswer === 'function' && (!isChoiceA || !isChoiceB)) {
    const textA = !isChoiceA ? String(formatAnswer(current) ?? '') : '';
    const textB = !isChoiceB ? String(formatAnswer(other) ?? '') : '';
    if (textA && textB) {
      answerA = diffTextSegments(textA, textB, {
        minSharedChars: 2,
        minSharedRatio: 0.25,
        fallbackFullDiff: stemA.comparable,
      });
      answerB = diffTextSegments(textB, textA, {
        minSharedChars: 2,
        minSharedRatio: 0.25,
        fallbackFullDiff: stemB.comparable,
      });
    }
  }

  const hasAnyDiff = Boolean(
    stemA.hasDiff
    || stemB.hasDiff
    || optionsA.some(item => item.hasDiff)
    || optionsB.some(item => item.hasDiff)
    || answerA?.hasDiff
    || answerB?.hasDiff
  );

  return { stemA, stemB, optionsA, optionsB, answerA, answerB, hasAnyDiff };
}
