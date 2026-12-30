import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  INNOVATION_B3_REVIEW_GROUPS,
  INNOVATION_CANONICAL_QUESTION_COUNT,
  INNOVATION_DISPLAY_QUESTION_COUNT,
  INNOVATION_DUPLICATE_COUNT,
  INNOVATION_DUPLICATE_OF,
  INNOVATION_EQUIVALENCE_GROUPS,
  INNOVATION_EQUIVALENCE_GROUP_COUNT,
  INNOVATION_TOTAL_QUESTION_COUNT,
  canonicalInnovationQuestionId,
  getInnovationDuplicateReviewHint,
  getInnovationDuplicateOf,
  getInnovationEquivalenceGroup,
  getInnovationEquivalenceGroupKey,
  getInnovationEquivalentPeerIds
} from './innovationDuplicates.js';
import {getQuestionStateKey} from './questionStateKey.js';
import {parseInnovationJson} from './innovationBank.js';
import {normalizeQuestionId, normalizeSet, hasQuestionState} from './questionId.js';
import {normalizeCorrectStreaks} from './mastery.js';
import {migrateHanziHistory, migrateHanziNotes} from './hanziRevision.js';
import {normalizeProgress, makeJournal, diffProgress, applyOps, mergeJournalWrite} from './progressSync.js';
import {normalizeLastSession, resolveLastSessionQuestions} from './lastSession.js';
import {parseBackup} from '../learning/backup.js';
import {replayEvents, dailyPlan} from '../learning/scheduler.js';
import {buildPersonalWrongRanking, publicRankingRows} from './rankingMerge.js';
import {buildEquivalentOptionMap, getQuestionAnswerIndices, mapEquivalentSelection} from './equivalenceOptions.js';
import {computeQuizSessionStats} from './quizSessionStats.js';
import {reconcileEquivalenceProgress, summarizeEquivalentHistory, normalizeEquivalenceProgressView} from './equivalenceState.js';
import {mergeMatchedQuestionProgress} from './crossBankProgress.js';

const rawBank=JSON.parse(readFileSync(new URL('../../public/innovation.json',import.meta.url),'utf8'));
const bank=parseInnovationJson(rawBank);
const flatBank=Object.values(bank).flat();
const byId=new Map(flatBank.map((q)=>[q.id,q]));
const audit=JSON.parse(readFileSync(new URL('../../../docs/question-bank-dedup-audit.json',import.meta.url),'utf8'));

test('duplicateOf 映射覆盖 173 组重复题，B2-B5 保留项不进入映射', () => {
  assert.equal(INNOVATION_DUPLICATE_COUNT, 173);
  assert.equal(INNOVATION_TOTAL_QUESTION_COUNT, 1568);
  assert.equal(INNOVATION_DISPLAY_QUESTION_COUNT, 1568);
  assert.equal(INNOVATION_EQUIVALENCE_GROUP_COUNT, 1395);
  assert.equal(INNOVATION_CANONICAL_QUESTION_COUNT, 1395);
  assert.equal(Object.keys(INNOVATION_DUPLICATE_OF).length, 173);
  assert.equal(INNOVATION_EQUIVALENCE_GROUPS.length, 173);
  assert.equal(new Set(Object.values(INNOVATION_DUPLICATE_OF)).size, 173, '每个规范题只对应一个重复副本，无链式映射');
  for (const [alias, canonical] of Object.entries(INNOVATION_DUPLICATE_OF)) {
    assert.ok(!Object.hasOwn(INNOVATION_DUPLICATE_OF, canonical), `${canonical} 不应再是别名`);
    assert.equal(canonicalInnovationQuestionId(alias), canonical);
    assert.equal(getInnovationEquivalenceGroupKey(alias), canonical);
    assert.deepEqual([...getInnovationEquivalenceGroup(alias)].sort(), [alias, canonical].sort());
    assert.deepEqual(getInnovationEquivalentPeerIds(alias), [canonical]);
  }
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-167'], 'L7-2');
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-15'], 'OLD-99-1');
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-725'], 'OLD-99-724');
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-762'], 'OLD-99-761');
  assert.equal(INNOVATION_DUPLICATE_OF['L4-69'], 'L3-69');
  assert.equal(INNOVATION_DUPLICATE_OF['L4-70'], 'L3-70');

  assert.deepEqual(INNOVATION_DUPLICATE_OF, audit.duplicateOf);
  assert.equal(audit.summary.finalDedup.mode, 'full-display-shared-state');
  assert.equal(audit.summary.finalDedup.totalAliasGroups, 173);
  assert.equal(audit.summary.finalDedup.visibleQuestions, 1568);
  assert.equal(audit.summary.finalDedup.equivalenceGroups, 1395);
  assert.equal(audit.summary.finalDedup.progressTotalQuestions, 1395);
  assert.equal(audit.summary.finalDedup.hiddenQuestions, 0);
  assert.equal(audit.summary.finalDedup.visibleByChapter['OLD-99'], 976);

  // 用户逐项批注：B2/B3/B4/B5 全部保留双边，不加入等价组映射。
  for (const group of [
    ...audit.nearDuplicates.B2_optionSuperset,
    ...audit.nearDuplicates.B3_conflicts,
    ...audit.nearDuplicates.B4_crossType,
    ...audit.nearDuplicates.fillChoicePairs.map((pair) => ({ ids: [pair.fill, pair.choice] }))
  ]) {
    for (const id of group.ids) assert.equal(getInnovationDuplicateOf(id), null, `${id} 不应进入等价组`);
  }
  for (const id of ['L5-37', 'OLD-99-171', 'OLD-99-173', 'OLD-99-174', 'OLD-99-936']) assert.equal(getInnovationDuplicateOf(id), null, `${id} 属于 B4/B5 全部保留范围`);
  assert.equal(INNOVATION_B3_REVIEW_GROUPS.length, 7);
  assert.ok(getInnovationDuplicateReviewHint('L2-82'));
  assert.ok(getInnovationDuplicateReviewHint('OLD-99-476'));
});

test('B1 30 组按逐组批注全部纳入 duplicateOf，并落实三项特殊修正', () => {
  const groups=audit.nearDuplicates.B1_wordingVariants;
  assert.equal(groups.length, 30);
  for (const group of groups) {
    assert.equal(group.decision, 'confirmed-duplicate');
    assert.ok(group.canonicalId && group.aliasId);
    assert.equal(INNOVATION_DUPLICATE_OF[group.aliasId], group.canonicalId);
    assert.equal(getInnovationDuplicateOf(group.canonicalId), null);
  }
  assert.equal(INNOVATION_DUPLICATE_OF['L2-27'], 'L2-24');
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-161'], 'OLD-99-162');
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-264'], 'OLD-99-263');
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-229'], 'L7-44');
  assert.equal(INNOVATION_DUPLICATE_OF['OLD-99-660'], 'L2-86');

  for (const id of ['L7-44', 'OLD-99-229']) {
    const question=byId.get(id);
    assert.ok(question.question.includes('商业计划书'), `${id} 题干应为商业计划书`);
    assert.ok(!question.question.includes('商业技术书'), `${id} 题干不应残留商业技术书`);
  }
  assert.ok(!byId.get('L7-44').explanation.includes('商业技术书'));
  const l227=byId.get('L2-27');
  assert.equal(l227.question, '创新思维不包括');
  assert.ok(!l227.explanation.includes('不不包括'));
  const l226=byId.get('L2-24');
  assert.equal(l226.question, '创新思维不包括');
  const l286=byId.get('L2-86');
  assert.ok(l286.explanation.includes('要点之一'));
  assert.ok(l286.explanation.includes('关键'));
  assert.ok(l286.explanation.includes('近似重复表述差异说明'));
});

test('全库 1568 题完整展示：OLD-99 976、L1-L7 592，重复题不再隐藏且附加 duplicateOf 元数据', () => {
  assert.equal(flatBank.length, 1568);
  assert.equal(Object.values(rawBank).flat().length, 1568);
  const counts=Object.fromEntries(Object.entries(bank).map(([k,v])=>[k,v.length]));
  assert.deepEqual(counts, {1:75,2:96,3:77,4:80,5:90,6:86,7:88,99:976});
  assert.equal(bank['1'].length+bank['2'].length+bank['3'].length+bank['4'].length+bank['5'].length+bank['6'].length+bank['7'].length, 592);

  // 全量展示：旧 OLD 别名与规范题同时保留在题库中，仅附加运行期 duplicateOf。
  for (const id of ['OLD-99-167', 'OLD-99-151', 'OLD-99-161', 'OLD-99-229', 'OLD-99-264', 'OLD-99-660', 'L4-69']) {
    assert.ok(byId.has(id), `${id} 必须在全量题库中完整展示`);
  }
  assert.equal(byId.get('OLD-99-167').duplicateOf, 'L7-2');
  assert.equal(byId.get('L7-2').duplicateOf, undefined);
  assert.equal(byId.get('L4-69').duplicateOf, 'L3-69');
  assert.equal(byId.get('L2-27').duplicateOf, 'L2-24');
  assert.equal(byId.get('OLD-99-171').duplicateOf, undefined);
  assert.equal(byId.get('OLD-99-173').duplicateOf, undefined);
  assert.equal(byId.get('OLD-99-174').duplicateOf, undefined);
  assert.equal(new Set(flatBank.map((q)=>q.id)).size, 1568);
});

test('题号状态映射到稳定 groupKey；历史与笔记保留各题号独立内容', () => {
  assert.equal(normalizeQuestionId('OLD-99-167'), 'L7-2');
  assert.equal(normalizeQuestionId('L4-70'), 'L3-70');
  assert.equal(getQuestionStateKey('OLD-99-229'), 'L7-44');
  assert.equal(getQuestionStateKey('OLD-99-264'), 'OLD-99-263');
  assert.deepEqual([...normalizeSet(['OLD-99-167', 'L7-2', 'L7-3'])].sort(), ['L7-2', 'L7-3']);
  assert.equal(hasQuestionState(new Set(['L7-2']), 'OLD-99-167'), true);
  assert.equal(hasQuestionState(new Set(['L7-2']), 'L7-3'), false);

  assert.deepEqual(normalizeCorrectStreaks({'OLD-99-167': 2, 'L7-2': 4}), {'L7-2': 4});
  assert.deepEqual(normalizeCorrectStreaks({'OLD-99-167': 3, 'L7-3': 2, 'L7-2': 2}), {'L7-2': 3, 'L7-3': 2});

  // 原始历史记录不删除、不重写题号；笔记按各自题号独立，不共享内容。
  const migratedHistory = migrateHanziHistory([
    {id: 'h1', questionId: 'OLD-99-167', timestamp: '2026-12-01T00:00:00.000Z', action: 'answer', isCorrect: false},
    {id: 'h2', questionId: 'L4-69', timestamp: '2026-12-02T00:00:00.000Z', action: 'answer', isCorrect: true}
  ]);
  assert.deepEqual(migratedHistory.map((h) => h.questionId), ['OLD-99-167', 'L4-69']);
  const notes = migrateHanziNotes({'OLD-99-167': ['旧笔记'], 'L7-2': ['新笔记']});
  assert.deepEqual(notes, {'OLD-99-167': ['旧笔记'], 'L7-2': ['新笔记']});
});

test('等价组共享状态：同组任一题作答后所有成员命中同一份状态', () => {
  const brushed=normalizeSet(['OLD-99-167']);
  assert.equal(hasQuestionState(brushed, 'OLD-99-167'), true);
  assert.equal(hasQuestionState(brushed, 'L7-2'), true);
  assert.deepEqual([...brushed], ['L7-2'], '状态集合只维护 groupKey 一份，不复制到成员题号');

  const reconciled=reconcileEquivalenceProgress({
    brushedIds:['OLD-99-15'],
    wrongIds:['OLD-99-15'],
    favoriteIds:['OLD-99-167'],
    masteredIds:['L7-2'],
    correctStreaks:{'OLD-99-167':2,'L7-2':2},
    history:[
      {id:'old-wrong',questionId:'OLD-99-167',action:'answer',isCorrect:false,timestamp:'2026-12-01T00:00:00.000Z'},
      {id:'old-right',questionId:'L7-2',action:'answer',isCorrect:true,timestamp:'2026-12-02T00:00:00.000Z'}
    ]
  });
  assert.ok(reconciled.brushedIds.has('OLD-99-1'));
  assert.ok(reconciled.wrongIds.has('OLD-99-1'));
  assert.ok(reconciled.favoriteIds.has('L7-2'));
  assert.ok(reconciled.masteredIds.has('L7-2'));
  assert.equal(reconciled.correctStreaks['L7-2'], 2);
  assert.equal(reconciled.history.length, 2);
  assert.deepEqual(reconciled.history.map((item)=>item.questionId), ['OLD-99-167','L7-2']);
});

test('历史合并规则：最近作答优先、曾答错且未掌握保留错题、掌握后移出、连击按组去重', () => {
  const history=[
    {id:'a',questionId:'OLD-99-167',action:'answer',isCorrect:false,timestamp:'2026-12-01T08:00:00.000Z'},
    {id:'b',questionId:'L7-2',action:'answer',isCorrect:true,timestamp:'2026-12-02T08:00:00.000Z'}
  ];
  const summary=summarizeEquivalentHistory(history);
  assert.equal(summary.get('L7-2').latestIsCorrect, true);
  assert.equal(summary.get('L7-2').everWrong, true);
  assert.equal(summary.get('L7-2').trailingCorrect, 1);
  assert.equal(summary.get('L7-2').attempts, 2);

  // 最近一次答对但尚未掌握（未达到连击阈值）：曾答错，仍保留在错题。
  const unmastered=reconcileEquivalenceProgress({history, correctStreaks:{'OLD-99-167':1,'L7-2':3}});
  assert.ok(unmastered.wrongIds.has('L7-2'));
  assert.equal(unmastered.masteredIds.has('L7-2'), false);
  assert.equal(unmastered.correctStreaks['L7-2'], 3, '连击只保留一份且不累加');

  // 已掌握：错题移出，保留掌握状态。
  const mastered=reconcileEquivalenceProgress({history, wrongIds:['L7-2'], masteredIds:['L7-2']});
  assert.equal(mastered.wrongIds.has('L7-2'), false);
  assert.ok(mastered.masteredIds.has('L7-2'));

  // 最近一次答错：连击清零、错题保留。
  const latestWrong=reconcileEquivalenceProgress({history:[
    {id:'c',questionId:'L7-2',action:'answer',isCorrect:true,timestamp:'2026-12-01T08:00:00.000Z'},
    {id:'d',questionId:'OLD-99-167',action:'answer',isCorrect:false,timestamp:'2026-12-03T08:00:00.000Z'}
  ], correctStreaks:{'L7-2':2}});
  assert.equal(latestWrong.correctStreaks['L7-2'], undefined);
  assert.ok(latestWrong.wrongIds.has('L7-2'));
});

test('云同步与 outbox：进度字段映射到 groupKey，历史保留原始 question_id', () => {
  const progress = normalizeProgress({
    brushedIds: ['OLD-99-167', 'L4-69'],
    wrongIds: ['OLD-99-15', 'OLD-99-1'],
    favoriteIds: ['OLD-99-725', 'OLD-99-724'],
    masteredIds: ['OLD-99-762'],
    memorizedIds: ['OLD-99-167'],
    history: [
      {id: 'a', questionId: 'OLD-99-167', timestamp: '2026-12-01T00:00:00.000Z', action: 'answer', isCorrect: false},
      {id: 'b', questionId: 'L7-2', timestamp: '2026-12-01T00:00:00.000Z', action: 'answer', isCorrect: true}
    ]
  });
  assert.deepEqual(progress.brushedIds, ['L3-69', 'L7-2']);
  assert.deepEqual(progress.wrongIds, ['OLD-99-1']);
  assert.deepEqual(progress.favoriteIds, ['OLD-99-724']);
  assert.deepEqual(progress.masteredIds, ['OLD-99-761']);
  assert.deepEqual(progress.memorizedIds, ['L7-2']);
  assert.equal(progress.history.length, 2, '旧题号与新题号的两次真实作答历史都保留');
  assert.deepEqual(progress.history.map((h) => h.questionId).sort(), ['L7-2', 'OLD-99-167']);

  // 旧 outbox pending 中的旧题号键映射到 groupKey；新变更只产生 groupKey 操作。
  const journal = makeJournal({brushedIds: ['OLD-99-167'], history: [{id: 'h', questionId: 'OLD-99-167', timestamp: '2026-12-01T00:00:00.000Z', action: 'answer', isCorrect: false}]});
  const brushedOps = journal.pending.filter((op) => op.field === 'brushedIds');
  assert.deepEqual(brushedOps.map((op) => op.key), ['L7-2']);
  const evolved = diffProgress({brushedIds: ['OLD-99-167']}, {brushedIds: ['OLD-99-167', 'L4-69'], history: progress.history});
  assert.ok(evolved.filter((op) => op.field === 'brushedIds').every((op) => op.key === 'L3-69'));
  const cloud = applyOps({brushedIds: ['OLD-99-167']}, [{id: 'legacy-op', field: 'brushedIds', key: 'OLD-99-167', value: 'OLD-99-167'}]);
  assert.deepEqual(cloud.brushedIds, ['L7-2']);
  assert.deepEqual(applyOps(cloud, [{id: 'legacy-remove', field: 'brushedIds', key: 'OLD-99-167', value: null}]).brushedIds, []);
});

test('旧题号的上次练习会话恢复：保留全量展示题号，不删减、不重复折叠', () => {
  const session = normalizeLastSession({
    subjectId: 'innovation',
    mode: 'quiz',
    questionIds: ['OLD-99-167', 'L7-2', 'L4-69', 'L7-3'],
    currentIndex: 1,
    answerResults: {'OLD-99-167': 'correct'},
    selectedByQuestion: {'L4-69': [2]}
  }, 'innovation');
  assert.deepEqual(session.questionIds, ['OLD-99-167', 'L7-2', 'L4-69', 'L7-3']);
  assert.equal(session.currentIndex, 1);

  const resolved = resolveLastSessionQuestions({
    subjectId: 'innovation',
    questionIds: ['OLD-99-167', 'L7-3', 'OLD-99-15'],
    currentIndex: 2
  }, bank);
  assert.deepEqual(resolved.questions.map((q) => q.id), ['OLD-99-167', 'L7-3', 'OLD-99-15']);
  assert.equal(resolved.currentIndex, 2);
});

test('智能学习：旧题号备份可导入，事件重放归并到等价组规范题卡且调度按组去重', () => {
  const validIds = new Set(flatBank.map((q) => q.id));
  const raw = JSON.stringify({
    format: 'qbank-smart-learning-v1',
    subject: 'innovation',
    exportedAt: 1790000000000,
    events: [{
      id: '11111111-1111-4111-8111-111111111111',
      at: 1780000000000,
      day: '2026-05-29',
      kind: 'intro',
      questionId: 'OLD-99-167'
    }]
  });
  const parsed = parseBackup(raw, 'innovation', validIds, 1790000000000);
  assert.equal(parsed[0].questionId, 'OLD-99-167', '备份导入保留原始题号，旧别名仍有效');

  const events = [
    {id: 'e1', kind: 'intro', at: 1780000000000, day: '2026-05-29', questionId: 'OLD-99-167'},
    {id: 'e2', kind: 'rate', at: 1780000060000, day: '2026-05-29', questionId: 'L7-2', rating: 3}
  ];
  const state = replayEvents(events);
  assert.deepEqual(Object.keys(state.cards), ['L7-2']);
  assert.equal(state.cards['L7-2'].attempts, 1);

  const plan = dailyPlan(['OLD-99-167', 'L7-2', 'L7-3'], state.cards, {exam: '2026-06-01', reserve: 1, startDay: '2026-05-29', scope: 'all', target: 0.9}, Date.parse('2026-05-30T08:00:00+08:00'));
  assert.equal(plan.unseen.length, 1, '同组两张卡片只算一个未学新题');
  assert.ok(plan.unseen.includes('L7-3'));
});

test('选项顺序与文字不同的等价组按选项语义映射，不直接复制错误下标', () => {
  const q263 = byId.get('OLD-99-263');
  const q264 = byId.get('OLD-99-264');
  assert.notDeepEqual(getQuestionAnswerIndices(q263), getQuestionAnswerIndices(q264), '263/264 正确答案下标不同');
  assert.deepEqual(mapEquivalentSelection(q263, q264, [0], {isCorrect: true}), [1]);
  assert.deepEqual(mapEquivalentSelection(q264, q263, [1], {isCorrect: true}), [0]);
  assert.deepEqual(mapEquivalentSelection(q263, q264, [1], {isCorrect: false}), [0], '263 错选 B 应映射到 264 的等价错误项 A');
  assert.deepEqual(mapEquivalentSelection(q264, q263, [0], {isCorrect: false}), [1], '264 错选 A 应映射到 263 的等价错误项 B');

  for (const [alias, canonical] of Object.entries(INNOVATION_DUPLICATE_OF)) {
    const source = byId.get(canonical);
    const target = byId.get(alias);
    if (!source || !target || !Array.isArray(source.options) || !Array.isArray(target.options)) continue;
    const map = buildEquivalentOptionMap(source, target);
    const mappedCorrect = getQuestionAnswerIndices(source).map((index) => map[index]).filter((index) => Number.isInteger(index)).sort((a, b) => a - b);
    assert.deepEqual(mappedCorrect, getQuestionAnswerIndices(target), `${canonical} → ${alias} 正确选项语义映射必须一致`);
  }
});

test('全站榜与个人榜单按规范 groupKey 合并 OLD/规范题的统计，统计不重复计数', () => {
  const rows = publicRankingRows([
    {questionId: 'OLD-99-167', errorCount: 2, totalAttempts: 3, optionStats: {A: 1}, rank: 1},
    {questionId: 'L7-2', errorCount: 1, totalAttempts: 2, optionStats: {A: 1}, rank: 2},
    {questionId: 'L7-3', errorCount: 0, totalAttempts: 1, rank: 3}
  ], 'innovation', 10);
  assert.deepEqual(rows.map((r) => r.questionId), ['L7-2', 'L7-3']);
  assert.equal(rows[0].errorCount, 3);
  assert.equal(rows[0].totalAttempts, 5);
  assert.equal(rows[0].optionStats.A, 2);

  const personal = buildPersonalWrongRanking({
    questions: flatBank,
    history: [
      {id: 'p1', questionId: 'OLD-99-167', action: 'answer', isCorrect: false, timestamp: '2026-12-01T00:00:00.000Z'},
      {id: 'p2', questionId: 'L7-2', action: 'answer', isCorrect: true, timestamp: '2026-12-02T00:00:00.000Z'}
    ],
    wrongIds: ['OLD-99-167', 'L7-2']
  });
  assert.equal(personal.length, 1);
  assert.equal(personal[0].questionId, 'L7-2');
  assert.equal(personal[0].errorCount, 1);
  assert.equal(personal[0].totalAttempts, 2);
});


test('会话侧栏统计按等价组去重，组内重复题只计一次', () => {
  const questions = [
    {id: 'L7-2', type: 'single'},
    {id: 'OLD-99-167', type: 'single'},
    {id: 'L7-3', type: 'single'}
  ];
  const stats = computeQuizSessionStats(questions, { 'L7-2': 'correct' });
  assert.equal(stats.total, 2, 'L7-2 与 OLD-99-167 属于同一等价组');
  assert.equal(stats.answered, 1);
  assert.equal(stats.correct, 1);
  assert.equal(stats.wrong, 0);
  assert.equal(stats.remaining, 1);
});


test('云同步响应先对齐等价组派生状态，避免 mastered 与旧错题别名反复生成删除操作', () => {
  const legacyServer = normalizeProgress({
    wrongIds: ['OLD-99-167'],
    masteredIds: ['L7-2'],
    history: [{id: 'wrong-old', questionId: 'OLD-99-167', action: 'answer', isCorrect: false, timestamp: '2026-12-01T00:00:00.000Z'}]
  });
  const aligned = normalizeEquivalenceProgressView(legacyServer, {});
  assert.deepEqual(aligned.view.wrongIds, [], '已掌握题目的错题状态应在归一化视图中移除');
  assert.deepEqual(aligned.view.masteredIds, ['L7-2']);

  const stored = {view: legacyServer, pending: [], lastPull: 0};
  const next = {view: aligned.view, pending: [], lastPull: 1};
  const merged = mergeJournalWrite(stored, stored, next, 'remote', legacyServer, [], (view) => normalizeEquivalenceProgressView(view, {}).view);
  assert.deepEqual(merged.view.wrongIds, [], '写入 journal 的视图与界面状态一致，不再重新产生待上传 diff');
  assert.equal(diffProgress(merged.view, merged.view).length, 0);
  assert.equal(merged.pending.length, 0);

  // 即使云响应来自旧别名，前端也能稳定收敛，不会每轮同步都重新入队。
  const repeat = mergeJournalWrite(merged, merged, {...merged, lastPull: 2}, 'remote', legacyServer, [], (view) => normalizeEquivalenceProgressView(view, {}).view);
  assert.deepEqual(repeat.view.wrongIds, []);
  assert.equal(repeat.pending.length, 0);
});

test('非等价组题目（跨库同题与普通题）已清除的 wrongIds 不再按历史复活', () => {
  const pair = {publicId: 'HGD-XIGAI-Q1', privateId: 'PRV-bank-Q1', publicMasteryEligible: true, privateMasteryEligible: true};
  const history = [
    {id: 'x-wrong', questionId: pair.publicId, action: 'answer', isCorrect: false, timestamp: '2026-12-01T00:00:00.000Z'},
    {id: 'x-right', questionId: pair.privateId, action: 'answer', isCorrect: true, timestamp: '2026-12-02T00:00:00.000Z'},
    {id: 'p-wrong', questionId: 'PRV-bank-Q9', action: 'answer', isCorrect: false, timestamp: '2026-12-01T00:00:00.000Z'}
  ];

  // 跨库同题后来答对（未掌握）：mergeMatchedQuestionProgress 清除双方 wrongIds。
  const matched = mergeMatchedQuestionProgress({
    brushedIds: new Set([pair.publicId, pair.privateId, 'PRV-bank-Q9']),
    wrongIds: new Set([pair.publicId]),
    masteredIds: new Set(),
    correctStreaks: {},
    history
  }, [pair]);
  assert.equal(matched.wrongIds.has(pair.publicId), false);
  assert.equal(matched.wrongIds.has(pair.privateId), false);

  const cloudView = normalizeProgress({
    brushedIds: [...matched.brushedIds],
    wrongIds: [...matched.wrongIds],
    masteredIds: [...matched.masteredIds],
    history
  });
  const aligned = normalizeEquivalenceProgressView(cloudView, matched.correctStreaks);
  assert.deepEqual(aligned.view.wrongIds, [], '同步归一化不得复活跨库同题或普通题已清除的 wrongIds');

  const stored = {view: cloudView, pending: [], lastPull: 1};
  const next = {view: aligned.view, pending: [], lastPull: 2};
  const written = mergeJournalWrite(stored, stored, next, 'remote', cloudView, [], (view) => normalizeEquivalenceProgressView(view, matched.correctStreaks).view);
  assert.deepEqual(written.view.wrongIds, []);
  assert.equal(written.pending.length, 0);

  const afterEffect = mergeMatchedQuestionProgress({
    ...written.view,
    correctStreaks: aligned.correctStreaks
  }, [pair]);
  assert.equal(diffProgress(written.view, normalizeProgress({
    ...afterEffect,
    history: written.view.history
  })).length, 0, '同步后再次运行跨库合并应产生零 diff');
});
