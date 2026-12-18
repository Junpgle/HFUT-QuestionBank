import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchPrivateBankQuestionIds,
  matchPrivateBankQuestions,
  privateBankQuestionIdentity,
  privateBankAnswerChangedQuestionIds,
  getPrivateBankAnswerRevisionResets,
  normalizePrivateBankQuestionAliases,
  migratePrivateBankProgressAliases,
  reconcilePrivateBankChapters
} from './privateBankQuestionIdentity.js';

const q=(id,overrides={})=>({
  id,type:'single',question:'  中国   特色社会主义  ',options:['A. 选项甲','B. 选项乙'],rawAnswer:[0],category:'第一章',lectureId:1,explanation:'旧解析',
  ...overrides
});

test('题目重排、章节变化和解析修改后仍匹配原题 ID',()=>{
  const old=[q('PRV-bank-Q1'),q('PRV-bank-Q2',{question:'另一道题'})];
  const incoming=[
    q('temporary-1',{question:'另一道题',category:'第二章',lectureId:2,explanation:'新解析'}),
    q('temporary-2',{category:'新章节',lectureId:3,explanation:'更新后的解析'})
  ];
  assert.deepEqual(matchPrivateBankQuestionIds(old,incoming),['PRV-bank-Q2','PRV-bank-Q1']);
});

test('选项顺序改变但正确答案文本不变时仍匹配',()=>{
  const old=[q('PRV-bank-Q1')];
  const incoming=[q('temporary-1',{options:['B. 选项乙','A. 选项甲'],rawAnswer:[1]})];
  const [match]=matchPrivateBankQuestions(old,incoming);
  assert.equal(match.previousId,'PRV-bank-Q1');
  assert.equal(match.answerChanged,false);
  assert.equal(privateBankQuestionIdentity(old[0]),privateBankQuestionIdentity(incoming[0]));
});

test('答案修正不改变题目身份，但会标记答案版本变化',()=>{
  const old=[q('PRV-bank-Q1',{answerChangedAtVersion:2})];
  const [match]=matchPrivateBankQuestions(old,[q('temporary-1',{rawAnswer:[1]})]);
  assert.equal(match.previousId,'PRV-bank-Q1');
  assert.equal(match.status,'matched');
  assert.equal(match.answerChanged,true);
  assert.equal(match.previousAnswerChangedAtVersion,2);
});

test('题干或选择题选项实质变化时不继承旧 ID',()=>{
  const old=[q('PRV-bank-Q1')];
  assert.deepEqual(matchPrivateBankQuestionIds(old,[
    q('temporary-1',{question:'改写后的题干'}),
    q('temporary-2',{options:['A. 新选项','B. 另一个选项']})
  ]),[null,null]);
});

test('填空题答案存放在 options[0]，修改答案仍能识别为同一道题',()=>{
  const old=[q('PRV-bank-Q1',{type:'fill',question:'中国的首都是哪里？',options:['北京'],rawAnswer:[0]})];
  const incoming=[q('temporary-1',{type:'fill',question:'中国的首都是哪里？',options:['北京市'],rawAnswer:[0]})];
  const [match]=matchPrivateBankQuestions(old,incoming);
  assert.equal(match.previousId,'PRV-bank-Q1');
  assert.equal(match.answerChanged,true);
});

test('同章节完全重复且解析也相同的题目不按数组顺序猜测 ID',()=>{
  const old=[q('PRV-bank-Q1'),q('PRV-bank-Q2')];
  const matches=matchPrivateBankQuestions(old,[q('new-1'),q('new-2'),q('new-3')]);
  assert.equal(matches.every(match=>match.status==='ambiguous'&&!match.previousId),true);
});

test('同章节重复题可按不同解析内容唯一消歧',()=>{
  const old=[
    q('PRV-bank-Q1',{explanation:'解释甲'}),
    q('PRV-bank-Q2',{explanation:'解释乙'})
  ];
  const incoming=[
    q('new-1',{explanation:'解释乙'}),
    q('new-2',{explanation:'解释甲'})
  ];
  assert.deepEqual(matchPrivateBankQuestionIds(old,incoming),['PRV-bank-Q2','PRV-bank-Q1']);
});

test('同章节重复题答案同时修订时可按解析唯一匹配',()=>{
  const old=[
    q('PRV-bank-Q1',{explanation:'解释甲',rawAnswer:[0]}),
    q('PRV-bank-Q2',{explanation:'解释乙',rawAnswer:[1]})
  ];
  const incoming=[
    q('new-1',{explanation:'解释乙',rawAnswer:[0]}),
    q('new-2',{explanation:'解释甲',rawAnswer:[1]})
  ];
  const matches=matchPrivateBankQuestions(old,incoming);
  assert.deepEqual(matches.map(match=>match.previousId),['PRV-bank-Q2','PRV-bank-Q1']);
  assert.equal(matches.every(match=>match.answerChanged),true);
});

test('重复题分布在不同章节时优先按章节名映射，不依赖题目顺序',()=>{
  const old=[
    q('PRV-bank-Q1',{category:'第一章',lectureId:1}),
    q('PRV-bank-Q2',{category:'第二章',lectureId:2})
  ];
  const incoming=[
    q('new-1',{category:'第二章',lectureId:2}),
    q('new-2',{category:'第一章',lectureId:1})
  ];
  assert.deepEqual(matchPrivateBankQuestionIds(old,incoming),['PRV-bank-Q2','PRV-bank-Q1']);
});

test('跨章节重复题改名且答案不变时可按答案和解析消歧',()=>{
  const old=[
    q('PRV-bank-Q1',{category:'第一章',lectureId:1,explanation:'解释甲',rawAnswer:[0]}),
    q('PRV-bank-Q2',{category:'第二章',lectureId:2,explanation:'解释乙',rawAnswer:[1]})
  ];
  const incoming=[
    q('new-1',{category:'导论乙',lectureId:8,explanation:'解释乙',rawAnswer:[1]}),
    q('new-2',{category:'导论甲',lectureId:9,explanation:'解释甲',rawAnswer:[0]})
  ];
  const matches=matchPrivateBankQuestions(old,incoming);
  assert.deepEqual(matches.map(match=>match.previousId),['PRV-bank-Q2','PRV-bank-Q1']);
  assert.equal(matches.every(match=>!match.answerChanged),true);
});

test('跨章节重复题同时改名和修订答案时不单凭解析猜测旧 ID',()=>{
  const old=[
    q('PRV-bank-Q1',{category:'第一章',lectureId:1,explanation:'解释甲',rawAnswer:[0]}),
    q('PRV-bank-Q2',{category:'第二章',lectureId:2,explanation:'解释乙',rawAnswer:[1]})
  ];
  const incoming=[
    q('new-1',{category:'导论乙',lectureId:8,explanation:'解释乙',rawAnswer:[0]}),
    q('new-2',{category:'导论甲',lectureId:9,explanation:'解释甲',rawAnswer:[1]})
  ];
  const matches=matchPrivateBankQuestions(old,incoming);
  assert.equal(matches.every(match=>match.status==='ambiguous'&&!match.previousId),true);
});

test('跨章节重复题同时改名且无法消歧时阻止自动继承',()=>{
  const old=[
    q('PRV-bank-Q1',{category:'第一章',lectureId:1}),
    q('PRV-bank-Q2',{category:'第二章',lectureId:2})
  ];
  const incoming=[
    q('new-1',{category:'导论 A',lectureId:8}),
    q('new-2',{category:'导论 B',lectureId:9})
  ];
  const matches=matchPrivateBankQuestions(old,incoming);
  assert.equal(matches.every(match=>match.status==='ambiguous'&&!match.previousId),true);
});

test('重复题目的剩余匹配存在歧义时不猜测 ID',()=>{
  const old=[q('PRV-bank-Q1'),q('PRV-bank-Q2',{rawAnswer:[1]})];
  const [match]=matchPrivateBankQuestions(old,[q('new-1',{rawAnswer:[0,1]})]);
  assert.equal(match.previousId,null);
  assert.equal(match.status,'ambiguous');
});

test('同章节内多个重复题同时改答案时不按顺序猜测',()=>{
  const old=[
    q('PRV-bank-Q1',{type:'fill',question:'填空题题干',options:['旧答案甲'],rawAnswer:[0]}),
    q('PRV-bank-Q2',{type:'fill',question:'填空题题干',options:['旧答案乙'],rawAnswer:[0]})
  ];
  const incoming=[
    q('new-1',{type:'fill',question:'填空题题干',options:['新答案甲'],rawAnswer:[0]}),
    q('new-2',{type:'fill',question:'填空题题干',options:['新答案乙'],rawAnswer:[0]})
  ];
  const matches=matchPrivateBankQuestions(old,incoming);
  assert.equal(matches.every(match=>match.status==='ambiguous'&&!match.previousId),true);
});

test('章节重命名时按匹配题目沿用旧章节 ID',()=>{
  const oldChapters=[{id:1,name:'第一章'},{id:2,name:'第二章'}];
  const incomingChapters=[{id:8,name:'导论'},{id:9,name:'第二章'}];
  const incoming=[q('new-1',{lectureId:8,category:'导论'}),q('new-2',{lectureId:9,category:'第二章'})];
  const matches=[
    {previousId:'PRV-bank-Q1',previousLectureId:1},
    {previousId:'PRV-bank-Q2',previousLectureId:2}
  ];
  const result=reconcilePrivateBankChapters(oldChapters,incomingChapters,incoming,matches);
  assert.deepEqual(result.lectures,[{id:1,name:'导论'},{id:2,name:'第二章'}]);
  assert.deepEqual(result.questions.map(row=>row.lectureId),[1,2]);
  assert.equal(result.mapping[0].renamed,true);
});

test('章节合并或拆分存在歧义时分配新 ID，不复用错误章节',()=>{
  const oldChapters=[{id:1,name:'第一章'},{id:2,name:'第二章'}];
  const incomingChapters=[{id:8,name:'合并章节'},{id:9,name:'拆出章节 A'},{id:10,name:'拆出章节 B'}];
  const incoming=[
    q('new-1',{lectureId:8}),q('new-2',{lectureId:8}),
    q('new-3',{lectureId:9}),q('new-4',{lectureId:10})
  ];
  const matches=[
    {previousId:'PRV-bank-Q1',previousLectureId:1},
    {previousId:'PRV-bank-Q2',previousLectureId:2},
    {previousId:'PRV-bank-Q3',previousLectureId:1},
    {previousId:'PRV-bank-Q4',previousLectureId:1}
  ];
  const result=reconcilePrivateBankChapters(oldChapters,incomingChapters,incoming,matches);
  assert.deepEqual(result.lectures.map(row=>row.id),[3,4,5]);
  assert.equal(result.mapping.every(row=>!row.reused),true);
});

test('按用户上次见过的题库版本识别需要重置答案状态的题目',()=>{
  const questions=[
    {id:'PRV-bank-Q1',answerChangedAtVersion:1},
    {id:'PRV-bank-Q2',answerChangedAtVersion:2},
    {id:'PRV-bank-Q3',answerChangedAtVersion:4}
  ];
  assert.deepEqual([...privateBankAnswerChangedQuestionIds(questions,1)],['PRV-bank-Q2','PRV-bank-Q3']);
  assert.deepEqual([...privateBankAnswerChangedQuestionIds(questions,2)],['PRV-bank-Q3']);
  assert.deepEqual([...privateBankAnswerChangedQuestionIds(questions,4)],[]);
  assert.deepEqual([...privateBankAnswerChangedQuestionIds(questions,undefined)],['PRV-bank-Q2','PRV-bank-Q3']);
});

test('答案修订后分别依据答题、掌握和背诵证据清理状态',()=>{
  const questions=[
    {id:'PRV-bank-Q1',answerChangedAtVersion:2,masteryEligible:true},
    {id:'PRV-bank-Q2',answerChangedAtVersion:2,masteryEligible:true},
    {id:'PRV-bank-Q3',answerChangedAtVersion:2,masteryEligible:true},
    {id:'PRV-bank-Q4',answerChangedAtVersion:2,masteryEligible:false}
  ];
  const history=[
    {questionId:'PRV-bank-Q1',action:'answer',answerRevisionVersion:1,countMastered:true},
    {questionId:'PRV-bank-Q1',action:'answer',answerRevisionVersion:2,countMastered:false,isCorrect:true},
    {questionId:'PRV-bank-Q2',action:'answer',answerRevisionVersion:2,countMastered:true,isCorrect:true},
    {questionId:'PRV-bank-Q3',action:'memorize',answerRevisionVersion:2},
    {questionId:'PRV-bank-Q4',action:'answer',answerRevisionVersion:2,countMastered:true,isCorrect:true}
  ];
  const result=getPrivateBankAnswerRevisionResets(questions,history,1);
  assert.deepEqual([...result.resetWrongIds],['PRV-bank-Q3']);
  assert.deepEqual([...result.resetMasteryIds],['PRV-bank-Q1','PRV-bank-Q3','PRV-bank-Q4']);
  assert.deepEqual([...result.resetMemorizedIds],['PRV-bank-Q1','PRV-bank-Q2','PRV-bank-Q4']);
});


test('旧版有完全相同的重复题、新版只保留一题时合并旧 ID 而不是报歧义',()=>{
  const old=[q('PRV-bank-Q2'),q('PRV-bank-Q1')];
  const [match]=matchPrivateBankQuestions(old,[q('temporary-1')]);
  assert.equal(match.status,'matched');
  assert.equal(match.previousId,'PRV-bank-Q1');
  assert.deepEqual(match.mergedPreviousIds,['PRV-bank-Q2']);
  assert.equal(match.answerChanged,false);
});

test('合并重复题时保留所有旧副本中最新的答案修订版本',()=>{
  const old=[
    q('PRV-bank-Q1',{answerChangedAtVersion:1}),
    q('PRV-bank-Q2',{answerChangedAtVersion:3})
  ];
  const [match]=matchPrivateBankQuestions(old,[q('temporary-1')]);
  assert.equal(match.status,'matched');
  assert.deepEqual(match.mergedPreviousIds,['PRV-bank-Q2']);
  assert.equal(match.previousAnswerChangedAtVersion,3);
});

test('旧版重复题已通过解析唯一匹配其中一题时，也会合并剩余重复 ID',()=>{
  const old=[
    q('PRV-bank-Q1',{explanation:'较完整的解析甲'}),
    q('PRV-bank-Q2',{explanation:'较完整的解析乙'})
  ];
  const [match]=matchPrivateBankQuestions(old,[
    q('temporary-1',{explanation:'较完整的解析甲'})
  ]);
  assert.equal(match.status,'matched');
  assert.equal(match.previousId,'PRV-bank-Q1');
  assert.deepEqual(match.mergedPreviousIds,['PRV-bank-Q2']);
});

test('旧版重复题的答案一致、新版修订答案时仍合并 ID 并触发答案修订',()=>{
  const old=[q('PRV-bank-Q1'),q('PRV-bank-Q2')];
  const [match]=matchPrivateBankQuestions(old,[q('temporary-1',{rawAnswer:[1]})]);
  assert.equal(match.status,'matched');
  assert.equal(match.previousId,'PRV-bank-Q1');
  assert.deepEqual(match.mergedPreviousIds,['PRV-bank-Q2']);
  assert.equal(match.answerChanged,true);
});

test('旧版同题存在不同答案时不自动合并，继续标记歧义',()=>{
  const old=[
    q('PRV-bank-Q1',{type:'fill',question:'填空题题干',options:['旧答案甲'],rawAnswer:[0]}),
    q('PRV-bank-Q2',{type:'fill',question:'填空题题干',options:['旧答案乙'],rawAnswer:[0]})
  ];
  const [match]=matchPrivateBankQuestions(old,[
    q('temporary-1',{type:'fill',question:'填空题题干',options:['新答案丙'],rawAnswer:[0]})
  ]);
  assert.equal(match.previousId,null);
  assert.equal(match.status,'ambiguous');
});

test('私有题库只接受指向当前存活题目 ID 的合并别名',()=>{
  assert.deepEqual(
    normalizePrivateBankQuestionAliases(
      [{fromId:'PRV-bank-Q2',toId:'PRV-bank-Q1'}],
      'bank',
      ['PRV-bank-Q1']
    ),
    [{fromId:'PRV-bank-Q2',toId:'PRV-bank-Q1'}]
  );
  assert.throws(
    ()=>normalizePrivateBankQuestionAliases(
      [{fromId:'PRV-bank-Q2',toId:'PRV-bank-Q3'}],
      'bank',
      ['PRV-bank-Q1']
    ),
    /无效的题目合并映射/
  );
});

test('重复题别名会迁移刷题、背诵、掌握、错题、收藏、连续答对和历史',()=>{
  const result=migratePrivateBankProgressAliases({
    brushedIds:new Set(['PRV-bank-Q2']),
    memorizedIds:new Set(['PRV-bank-Q2']),
    masteredIds:new Set(['PRV-bank-Q2']),
    wrongIds:new Set(['PRV-bank-Q2']),
    favoriteIds:new Set(['PRV-bank-Q2']),
    correctStreaks:{'PRV-bank-Q2':3},
    history:[
      {id:'old-wrong',questionId:'PRV-bank-Q2',action:'answer',isCorrect:false,timestamp:'2026-12-08T10:00:00.000Z'},
      {id:'new-correct',questionId:'PRV-bank-Q1',action:'answer',isCorrect:true,timestamp:'2026-12-08T11:00:00.000Z'}
    ]
  },[{fromId:'PRV-bank-Q2',toId:'PRV-bank-Q1'}]);
  for(const field of ['brushedIds','memorizedIds','masteredIds','favoriteIds']){
    assert.deepEqual([...result[field]],['PRV-bank-Q1']);
  }
  assert.deepEqual([...result.wrongIds],[]);
  assert.equal(result.correctStreaks['PRV-bank-Q1'],3);
  assert.equal(result.correctStreaks['PRV-bank-Q2'],undefined);
  assert.deepEqual(result.history.map(item=>item.questionId),['PRV-bank-Q1','PRV-bank-Q1']);
});

test('题干或选项仅相差“的”字时自动唯一匹配并保留原题 ID',()=>{
  const old=[
    q('PRV-bank-Q17',{
      question:'关于“六个必须坚持”，下列说法中错误是（）。',
      options:['A. 人民至上','B. 问题导向的实践']
    })
  ];
  const [match]=matchPrivateBankQuestions(old,[
    q('temporary-133',{
      question:'关于“六个必须坚持”，下列说法中错误的是（）。',
      options:['A. 人民至上','B. 问题导向实践']
    })
  ]);
  assert.equal(match.previousId,'PRV-bank-Q17');
  assert.equal(match.status,'matched');
  assert.equal(match.answerChanged,false);
  assert.equal(match.ignoredDe,true);
});

test('同时存在精确匹配和忽略“的”匹配时优先精确匹配',()=>{
  const old=[
    q('PRV-bank-Q1',{question:'下列说法中错误是（）'}),
    q('PRV-bank-Q2',{question:'下列说法中错误的是（）'})
  ];
  const matches=matchPrivateBankQuestions(old,[
    q('new-1',{question:'下列说法中错误的是（）'}),
    q('new-2',{question:'下列说法中错误是（）'})
  ]);
  assert.equal(matches[0].previousId,'PRV-bank-Q2');
  assert.equal(matches[0].ignoredDe,undefined);
  assert.equal(matches[1].previousId,'PRV-bank-Q1');
  assert.equal(matches[1].ignoredDe,undefined);
});

test('忽略“的”匹配且答案同时修订时标记 answerChanged',()=>{
  const old=[
    q('PRV-bank-Q10',{
      question:'下列说法错误是（）',
      options:['选项甲','选项乙'],
      rawAnswer:[0]
    })
  ];
  const [match]=matchPrivateBankQuestions(old,[
    q('new-10',{
      question:'下列说法错误的是（）',
      options:['选项甲','选项乙'],
      rawAnswer:[1]
    })
  ]);
  assert.equal(match.previousId,'PRV-bank-Q10');
  assert.equal(match.answerChanged,true);
  assert.equal(match.ignoredDe,true);
});

test('忽略“的”后若出现多对多歧义则不猜测匹配',()=>{
  const old=[
    q('PRV-bank-Q1',{question:'重要特征是（）'}),
    q('PRV-bank-Q2',{question:'重要特征的是（）'})
  ];
  const matches=matchPrivateBankQuestions(old,[
    q('new-1',{question:'重要的特征是（）'}),
    q('new-2',{question:'重要特征是的（）'})
  ]);
  assert.equal(matches.every(match=>match.status==='new'&&!match.previousId),true);
});
