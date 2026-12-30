// 创新创业题库重复题的规范题号映射，来源：docs/question-bank-dedup-audit.json 的 duplicateOf。
// 基本原则：L7↔OLD、L5↔OLD、其他 L×↔OLD-99 保留 L 侧；OLD-99 内部保留 1/724/761；
// L3↔L4 同为锁定分卷，按“保留较早讲次”约定保留 L3-69/L3-70，将 L4-69/L4-70 映射到 L3。
// 用户批注：B2/B3/B4/B5 全部保留双边，不加入本映射；其中 B4/B5 与完全重复候选重叠的
// OLD-99-171/OLD-99-173/OLD-99-174 一并保留，因此基础映射为 143 组。
// 用户逐组批注：B1 30 组全部确认为重复题并加入映射（L 侧优先；L2-27→L2-24；
// OLD 内部 OLD-99-161→OLD-99-162（选项文字更准确）、OLD-99-264→OLD-99-263（选项表述更完整））。
// 合计 173 个等价组：innovation.json 全库 1568 题完整展示（OLD-99 976、L1–L7 592），
// duplicateOf 用于共享答题状态（groupKey 为规范题号）与进度/统计按等价组去重，不再隐藏任何题目。
export const INNOVATION_DUPLICATE_OF = Object.freeze({
  'OLD-99-141': 'L1-25',
  'OLD-99-728': 'L1-66',
  'OLD-99-609': 'L1-67',
  'OLD-99-237': 'L2-11',
  'OLD-99-62': 'L2-12',
  'OLD-99-87': 'L2-13',
  'OLD-99-88': 'L2-14',
  'OLD-99-281': 'L2-15',
  'OLD-99-140': 'L2-16',
  'OLD-99-203': 'L2-17',
  'OLD-99-238': 'L2-2',
  'L2-27': 'L2-24',
  'OLD-99-235': 'L2-3',
  'OLD-99-17': 'L2-6',
  'OLD-99-283': 'L2-7',
  'OLD-99-11': 'L2-8',
  'OLD-99-660': 'L2-86',
  'OLD-99-627': 'L2-87',
  'OLD-99-138': 'L2-9',
  'OLD-99-144': 'L3-10',
  'OLD-99-22': 'L3-2',
  'OLD-99-151': 'L3-3',
  'OLD-99-230': 'L3-6',
  'L4-69': 'L3-69',
  'L4-70': 'L3-70',
  'OLD-99-776': 'L3-77',
  'OLD-99-18': 'L5-10',
  'OLD-99-198': 'L5-11',
  'OLD-99-137': 'L5-12',
  'OLD-99-131': 'L5-13',
  'OLD-99-280': 'L5-14',
  'OLD-99-104': 'L5-16',
  'OLD-99-158': 'L5-17',
  'OLD-99-60': 'L5-18',
  'OLD-99-9': 'L5-19',
  'OLD-99-242': 'L5-2',
  'OLD-99-185': 'L5-20',
  'OLD-99-186': 'L5-21',
  'OLD-99-211': 'L5-30',
  'OLD-99-65': 'L5-31',
  'OLD-99-68': 'L5-32',
  'OLD-99-126': 'L5-33',
  'OLD-99-103': 'L5-34',
  'OLD-99-100': 'L5-35',
  'OLD-99-240': 'L5-36',
  'OLD-99-175': 'L5-38',
  'OLD-99-101': 'L5-39',
  'OLD-99-187': 'L5-4',
  'OLD-99-241': 'L5-40',
  'OLD-99-181': 'L5-41',
  'OLD-99-6': 'L5-42',
  'OLD-99-213': 'L5-43',
  'OLD-99-177': 'L5-45',
  'OLD-99-183': 'L5-46',
  'OLD-99-232': 'L5-47',
  'OLD-99-182': 'L5-48',
  'OLD-99-92': 'L5-49',
  'OLD-99-189': 'L5-5',
  'OLD-99-233': 'L5-50',
  'OLD-99-102': 'L5-53',
  'OLD-99-53': 'L5-54',
  'OLD-99-188': 'L5-6',
  'OLD-99-373': 'L5-66',
  'OLD-99-471': 'L5-67',
  'OLD-99-491': 'L5-68',
  'OLD-99-470': 'L5-69',
  'OLD-99-150': 'L5-7',
  'OLD-99-477': 'L5-70',
  'OLD-99-492': 'L5-71',
  'OLD-99-357': 'L5-72',
  'OLD-99-469': 'L5-73',
  'OLD-99-756': 'L5-74',
  'OLD-99-754': 'L5-75',
  'OLD-99-749': 'L5-76',
  'OLD-99-748': 'L5-77',
  'OLD-99-704': 'L5-78',
  'OLD-99-750': 'L5-79',
  'OLD-99-143': 'L5-8',
  'OLD-99-802': 'L5-80',
  'OLD-99-650': 'L5-81',
  'OLD-99-694': 'L5-82',
  'OLD-99-655': 'L5-83',
  'OLD-99-705': 'L5-84',
  'OLD-99-598': 'L5-85',
  'OLD-99-751': 'L5-86',
  'OLD-99-755': 'L5-87',
  'OLD-99-647': 'L5-88',
  'OLD-99-722': 'L5-89',
  'OLD-99-123': 'L5-9',
  'OLD-99-752': 'L5-90',
  'OLD-99-693': 'L5-91',
  'OLD-99-588': 'L6-85',
  'OLD-99-279': 'L7-10',
  'OLD-99-271': 'L7-11',
  'OLD-99-98': 'L7-12',
  'OLD-99-95': 'L7-13',
  'OLD-99-7': 'L7-14',
  'OLD-99-8': 'L7-15',
  'OLD-99-94': 'L7-16',
  'OLD-99-210': 'L7-17',
  'OLD-99-231': 'L7-18',
  'OLD-99-212': 'L7-19',
  'OLD-99-167': 'L7-2',
  'OLD-99-269': 'L7-20',
  'OLD-99-209': 'L7-21',
  'OLD-99-274': 'L7-22',
  'OLD-99-170': 'L7-23',
  'OLD-99-99': 'L7-24',
  'OLD-99-239': 'L7-25',
  'OLD-99-164': 'L7-26',
  'OLD-99-284': 'L7-27',
  'OLD-99-147': 'L7-28',
  'OLD-99-169': 'L7-29',
  'OLD-99-145': 'L7-3',
  'OLD-99-199': 'L7-30',
  'OLD-99-190': 'L7-31',
  'OLD-99-208': 'L7-32',
  'OLD-99-166': 'L7-33',
  'OLD-99-160': 'L7-34',
  'OLD-99-97': 'L7-35',
  'OLD-99-224': 'L7-36',
  'OLD-99-25': 'L7-37',
  'OLD-99-159': 'L7-38',
  'OLD-99-228': 'L7-39',
  'OLD-99-261': 'L7-4',
  'OLD-99-96': 'L7-40',
  'OLD-99-216': 'L7-41',
  'OLD-99-71': 'L7-42',
  'OLD-99-80': 'L7-43',
  'OLD-99-229': 'L7-44',
  'OLD-99-165': 'L7-45',
  'OLD-99-93': 'L7-46',
  'OLD-99-105': 'L7-47',
  'OLD-99-106': 'L7-48',
  'OLD-99-266': 'L7-5',
  'OLD-99-273': 'L7-6',
  'OLD-99-372': 'L7-61',
  'OLD-99-451': 'L7-62',
  'OLD-99-494': 'L7-63',
  'OLD-99-417': 'L7-64',
  'OLD-99-472': 'L7-65',
  'OLD-99-364': 'L7-66',
  'OLD-99-514': 'L7-67',
  'OLD-99-495': 'L7-68',
  'OLD-99-368': 'L7-69',
  'OLD-99-247': 'L7-7',
  'OLD-99-735': 'L7-70',
  'OLD-99-793': 'L7-71',
  'OLD-99-813': 'L7-72',
  'OLD-99-737': 'L7-73',
  'OLD-99-814': 'L7-74',
  'OLD-99-596': 'L7-75',
  'OLD-99-732': 'L7-76',
  'OLD-99-712': 'L7-77',
  'OLD-99-798': 'L7-78',
  'OLD-99-713': 'L7-79',
  'OLD-99-276': 'L7-8',
  'OLD-99-799': 'L7-80',
  'OLD-99-740': 'L7-81',
  'OLD-99-739': 'L7-82',
  'OLD-99-736': 'L7-83',
  'OLD-99-733': 'L7-84',
  'OLD-99-593': 'L7-85',
  'OLD-99-721': 'L7-86',
  'OLD-99-742': 'L7-87',
  'OLD-99-741': 'L7-88',
  'OLD-99-734': 'L7-89',
  'OLD-99-267': 'L7-9',
  'OLD-99-15': 'OLD-99-1',
  'OLD-99-161': 'OLD-99-162',
  'OLD-99-264': 'OLD-99-263',
  'OLD-99-725': 'OLD-99-724',
  'OLD-99-762': 'OLD-99-761',
});

// 近似重复但答案/结构冲突的 7 组：不自动去重，保留人工复核提示。
export const INNOVATION_B3_REVIEW_GROUPS = Object.freeze([
  Object.freeze({"ids": ["L2-82", "OLD-99-476"], "type": "multiple", "note": "OLD 多“不断迭代”且计为正确（OLD=BDE，L2=BD）", "detail": "L2-82 选项4项答案 BD（提出假说、消化吸收）；OLD-99-476 选项5项答案 BDE（另含“不断迭代”）。"}),
  Object.freeze({"ids": ["L7-50", "OLD-99-313"], "type": "multiple", "note": "OLD 多“资源整合独创性”且计为正确（OLD=ABCE，L7=ABC）", "detail": "L7-50 选项含“团队独特性”为干扰项、答案 ABC；OLD-99-313 选项含“团队独特性/资源整合独创性”、答案 ABCE。"}),
  Object.freeze({"ids": ["L7-58", "OLD-99-422"], "type": "multiple", "note": "OLD 多“资源整合独创性”且计为正确（OLD=ABCE，L7=ABC）", "detail": "L7-58 选项含“品牌故事”为干扰项、答案 ABC；OLD-99-422 选项含“品牌故事/资源整合独创性”、答案 ABCE。"}),
  Object.freeze({"ids": ["L7-59", "OLD-99-504"], "type": "multiple", "note": "OLD 多“核心资源需求及整合策略”且计为正确（OLD=ABDE，L7=ABD）", "detail": "L7-59 选项含“股权结构”为干扰项、答案 ABD；OLD-99-504 选项含“股权结构/核心资源需求及整合策略”、答案 ABDE。"}),
  Object.freeze({"ids": ["L2-84", "OLD-99-475"], "type": "multiple", "note": "选项集合不同且答案不同（L2=观察/推理/仿真；OLD=推理/仿真）", "detail": "L2-84 选项：领悟/观察/推理/仿真，答案 BCD；OLD-99-475 选项：领悟/顿悟/突发/推理/仿真，答案 DE。"}),
  Object.freeze({"ids": ["L7-49", "OLD-99-506"], "type": "multiple", "note": "L7 将“定位及前景、商业模式、预期成效”合并为1项；OLD 拆成2项，故 OLD 多一个正确项", "detail": "L7-49 4项答案 ABCD；OLD-99-506 5项答案 ABCDE（D“概述定位及前景”、E“概述商业模式和预期成效”）。"}),
  Object.freeze({"ids": ["L7-53", "OLD-99-415", "OLD-99-416"], "type": "multiple", "note": "同一题干的3个不同选项版本，正确答案数不同（ABC / ABCE / ABCDE）", "detail": "L7-53：4项（含“宣传企业文化”干扰项）答案 ABC；OLD-99-415：5项（另含“供应商/代理商沟通”正确项）答案 ABCE；OLD-99-416：5项不同干扰项（招聘高级管理人才、让潜在客户了解产品等）答案 ABCDE。"})
]);

export const INNOVATION_DUPLICATE_COUNT = Object.keys(INNOVATION_DUPLICATE_OF).length;
export const INNOVATION_TOTAL_QUESTION_COUNT = 1568;
// 等价组去重后的可学习/统计单元数（1568 - 173 = 1395），用于进度与统计分母。
export const INNOVATION_EQUIVALENCE_GROUP_COUNT = INNOVATION_TOTAL_QUESTION_COUNT - INNOVATION_DUPLICATE_COUNT;
// 保留旧导出名，含义为等价组去重后的规范题号数量，不是展示题量。
export const INNOVATION_CANONICAL_QUESTION_COUNT = INNOVATION_EQUIVALENCE_GROUP_COUNT;
export const INNOVATION_DISPLAY_QUESTION_COUNT = INNOVATION_TOTAL_QUESTION_COUNT;

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export const canonicalInnovationQuestionId = (id) => {
  if (typeof id !== 'string' || !id) return id;
  let current = id;
  const seen = new Set();
  while (hasOwn(INNOVATION_DUPLICATE_OF, current) && !seen.has(current)) {
    seen.add(current);
    current = INNOVATION_DUPLICATE_OF[current];
  }
  return current;
};

export const getInnovationDuplicateOf = (id) =>
  typeof id === 'string' && hasOwn(INNOVATION_DUPLICATE_OF, id) ? INNOVATION_DUPLICATE_OF[id] : null;

export const isInnovationDuplicateId = (id) => getInnovationDuplicateOf(id) !== null;

export const isInnovationCanonicalId = (id) => typeof id === 'string' && /^(?:OLD-99-\d+|L\d+-\d+)$/.test(id) && !isInnovationDuplicateId(id);

// 兼容旧调用保留；当前展示与练习均使用完整题库，不再调用此函数隐藏题目。
export const dedupeInnovationBank = (bank) => {
  if (!bank || typeof bank !== 'object' || Array.isArray(bank)) return bank;
  return Object.fromEntries(Object.entries(bank).map(([chapter, rows]) => [
    chapter,
    Array.isArray(rows) ? rows.filter((q) => q && !isInnovationDuplicateId(q.id)) : rows
  ]));
};

export const withInnovationDuplicateMetadata = (bank) => {
  if (!bank || typeof bank !== 'object' || Array.isArray(bank)) return bank;
  let changed = false;
  const result = Object.fromEntries(Object.entries(bank).map(([chapter, rows]) => {
    if (!Array.isArray(rows)) return [chapter, rows];
    const nextRows = rows.map((q) => {
      if (!q || typeof q !== 'object') return q;
      const duplicateOf = getInnovationDuplicateOf(q.id);
      if (!duplicateOf || q.duplicateOf === duplicateOf) return q;
      changed = true;
      return { ...q, duplicateOf };
    });
    return [chapter, nextRows];
  }));
  return changed ? result : bank;
};

export const getInnovationCanonicalAliases = (canonicalId) =>
  Object.entries(INNOVATION_DUPLICATE_OF)
    .filter(([, target]) => target === canonicalId)
    .map(([alias]) => alias);

const buildInnovationEquivalenceGroups = () => {
  const aliasesByCanonical = new Map();
  for (const alias of Object.keys(INNOVATION_DUPLICATE_OF)) {
    const canonical = canonicalInnovationQuestionId(alias);
    const aliases = aliasesByCanonical.get(canonical) || [];
    aliases.push(alias);
    aliasesByCanonical.set(canonical, aliases);
  }
  return Object.freeze([...aliasesByCanonical.entries()]
    .map(([canonical, aliases]) => Object.freeze([canonical, ...aliases.sort()]))
    .sort((a, b) => a[0].localeCompare(b[0])));
};

export const INNOVATION_EQUIVALENCE_GROUPS = buildInnovationEquivalenceGroups();
const EQUIVALENCE_GROUP_BY_ID = new Map();
for (const group of INNOVATION_EQUIVALENCE_GROUPS) {
  for (const id of group) EQUIVALENCE_GROUP_BY_ID.set(id, group);
}

// 稳定 groupKey：有等价组的题取规范题号（如 L7-2、OLD-99-162），其余题保持自身题号。
export const getInnovationEquivalenceGroupKey = (id) => canonicalInnovationQuestionId(id);

// 返回该题所在的完整等价组（包含规范题号自身）；非重复题返回只含自身的数组。
export const getInnovationEquivalenceGroup = (id) => {
  if (typeof id !== 'string' || !id) return id ? [id] : [];
  const canonical = canonicalInnovationQuestionId(id);
  return EQUIVALENCE_GROUP_BY_ID.get(canonical) || [canonical];
};

// 返回同组其他题号（不含自身），用于历史摘要、UI 选项文本映射等。
export const getInnovationEquivalentPeerIds = (id) => {
  const canonical = canonicalInnovationQuestionId(id);
  return getInnovationEquivalenceGroup(canonical).filter((item) => item !== id);
};

export const getInnovationDuplicateReviewHint = (id) => {
  const canonical = canonicalInnovationQuestionId(id);
  const group = INNOVATION_B3_REVIEW_GROUPS.find((item) => item.ids.some((itemId) => canonicalInnovationQuestionId(itemId) === canonical || itemId === id));
  return group || null;
};
