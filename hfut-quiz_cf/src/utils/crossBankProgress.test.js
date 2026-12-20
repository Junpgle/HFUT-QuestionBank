import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeMatchedQuestionProgress,
  buildMatchedQuestionProgressPairs,
  mirrorMatchedLearningEvents,
  mirroredLearningEventId,
  isMirroredLearningEventId
} from './crossBankProgress.js';

const pair={publicId:'HGD-XIGAI-Q1',privateId:'PRV-bank-Q1',publicMasteryEligible:true,privateMasteryEligible:true};

test('只建立答案未变且双向唯一的习概题目映射',()=>{
  const sourceQuestions=[
    {id:'HGD-XIGAI-Q1'},
    {id:'HGD-XIGAI-Q2',masteryEligible:false},
    {id:'HGD-XIGAI-Q3'},
    {id:'HGD-XIGAI-Q4'}
  ];
  const matches=[
    {status:'matched',previousId:'PRV-bank-Q1',answerChanged:false},
    {status:'matched',previousId:'PRV-bank-Q2',answerChanged:false},
    {status:'matched',previousId:'PRV-bank-Q3',answerChanged:true},
    {status:'matched',previousId:'PRV-bank-Q1',answerChanged:false}
  ];
  const pairs=buildMatchedQuestionProgressPairs({
    sourceQuestions,
    matches,
    privateQuestions:[
      {id:'PRV-bank-Q1'},
      {id:'PRV-bank-Q2'},
      {id:'PRV-bank-Q3'}
    ],
    bankId:'bank',
    privateNonMasteryIds:['PRV-bank-Q2']
  });
  assert.deepEqual(pairs,[
    {
      publicId:'HGD-XIGAI-Q2',
      privateId:'PRV-bank-Q2',
      publicMasteryEligible:false,
      privateMasteryEligible:false
    }
  ]);
});

test('仅对唯一匹配题同步刷题、背诵、掌握、错题、收藏和连续答对',()=>{
  const result=mergeMatchedQuestionProgress({
    brushedIds:new Set(['HGD-XIGAI-Q1','HGD-XIGAI-Q2']),
    memorizedIds:new Set(['PRV-bank-Q1']),
    masteredIds:new Set(['HGD-XIGAI-Q1']),
    wrongIds:new Set(),
    favoriteIds:new Set(['PRV-bank-Q1']),
    correctStreaks:{'HGD-XIGAI-Q1':3},
    history:[]
  },[pair]);
  for(const field of ['brushedIds','memorizedIds','masteredIds','favoriteIds']){
    assert.equal(result[field].has(pair.publicId),true,field);
    assert.equal(result[field].has(pair.privateId),true,field);
  }
  assert.equal(result.brushedIds.has('HGD-XIGAI-Q2'),true);
  assert.equal(result.correctStreaks[pair.publicId],3);
  assert.equal(result.correctStreaks[pair.privateId],3);
});

test('只刷过但未答对的题目也会双向计入已刷进度',()=>{
  const fromPublic=mergeMatchedQuestionProgress({
    brushedIds:new Set([pair.publicId]),
    masteredIds:new Set(),
    wrongIds:new Set(),
    history:[]
  },[pair]);
  assert.equal(fromPublic.brushedIds.has(pair.publicId),true);
  assert.equal(fromPublic.brushedIds.has(pair.privateId),true);
  assert.equal(fromPublic.masteredIds.size,0);

  const fromPrivate=mergeMatchedQuestionProgress({
    brushedIds:new Set([pair.privateId]),
    masteredIds:new Set(),
    wrongIds:new Set(),
    history:[]
  },[pair]);
  assert.equal(fromPrivate.brushedIds.has(pair.publicId),true);
  assert.equal(fromPrivate.brushedIds.has(pair.privateId),true);
  assert.equal(fromPrivate.masteredIds.size,0);
});

test('最近一次答错优先于旧掌握状态，避免错误继承掌握度',()=>{
  const result=mergeMatchedQuestionProgress({
    masteredIds:new Set([pair.publicId]),
    wrongIds:new Set([pair.privateId]),
    correctStreaks:{[pair.publicId]:5,[pair.privateId]:2},
    history:[{questionId:pair.privateId,action:'answer',isCorrect:false,timestamp:'2026-12-13T10:00:00.000Z'}]
  },[pair]);
  assert.deepEqual([...result.wrongIds].sort(),[pair.privateId,pair.publicId].sort());
  assert.equal(result.masteredIds.size,0);
  assert.equal(Object.keys(result.correctStreaks).length,0);
});

test('后来答对可以清除另一版本的旧错题状态',()=>{
  const result=mergeMatchedQuestionProgress({
    masteredIds:new Set([pair.privateId]),
    wrongIds:new Set([pair.publicId]),
    history:[
      {questionId:pair.publicId,action:'answer',isCorrect:false,timestamp:'2026-12-12T10:00:00.000Z'},
      {questionId:pair.privateId,action:'answer',isCorrect:true,timestamp:'2026-12-13T10:00:00.000Z'}
    ]
  },[pair]);
  assert.equal(result.wrongIds.size,0);
  assert.deepEqual([...result.masteredIds].sort(),[pair.privateId,pair.publicId].sort());
});

test('一侧为非掌握型题目时，只在允许掌握的一侧保留掌握状态',()=>{
  const result=mergeMatchedQuestionProgress({
    masteredIds:new Set([pair.publicId]),
    correctStreaks:{[pair.publicId]:4}
  },[{...pair,privateMasteryEligible:false}]);
  assert.deepEqual([...result.masteredIds],[pair.publicId]);
  assert.equal(result.correctStreaks[pair.publicId],4);
  assert.equal(result.correctStreaks[pair.privateId],undefined);
});

test('不在匹配表中的题目保持原样',()=>{
  const result=mergeMatchedQuestionProgress({
    brushedIds:new Set(['HGD-XIGAI-Q2']),
    favoriteIds:new Set(['HGD-XIGAI-Q2'])
  },[pair]);
  assert.deepEqual([...result.brushedIds],['HGD-XIGAI-Q2']);
  assert.deepEqual([...result.favoriteIds],['HGD-XIGAI-Q2']);
});

test('FSRS 只镜像同题 intro/rate 事件，不复制学习计划，并防止循环镜像',()=>{
  const introId='123e4567-e89b-42d3-a456-426614174000';
  const rateId='123e4567-e89b-42d3-a456-426614174001';
  const events=[
    {id:introId,kind:'intro',questionId:pair.publicId,at:100,day:'2026-12-13',difficult:true},
    {id:rateId,kind:'rate',questionId:pair.publicId,at:200,day:'2026-12-13',rating:3,synced:true,relearnOf:introId},
    {id:'123e4567-e89b-42d3-a456-426614174002',kind:'plan',at:50,day:'2026-12-13',plan:{exam:'2026-12-20',reserve:2,scope:'all'}}
  ];
  const mirrored=mirrorMatchedLearningEvents(events,new Map([[pair.publicId,pair.privateId]]),'hgdmy-xigai');
  assert.equal(mirrored.length,2);
  assert.equal(mirrored[0].questionId,pair.privateId);
  assert.equal(mirrored[0].kind,'intro');
  assert.equal(isMirroredLearningEventId(mirrored[0].id),true);
  assert.equal(mirrored[1].questionId,pair.privateId);
  assert.equal(mirrored[1].relearnOf,mirrored[0].id);
  assert.equal('synced' in mirrored[1],false);
  assert.equal(mirrorMatchedLearningEvents(mirrored,new Map([[pair.privateId,pair.publicId]]),'private-bank').length,0);
  assert.equal(mirroredLearningEventId('hgdmy-xigai',introId),mirrored[0].id);
});

import {canSyncMatchedProgress,matchSharedQuestions,subjectAttemptHistory} from './crossBankProgress.js';
import {mergePrivateAndSharedRanking} from './rankingMerge.js';

test('老用户重启后已有本地进度时无需等待空日志恢复，空日志与跨账号仍隔离',()=>{
  const journal={userId:7,view:{brushedIds:[pair.publicId]}};
  assert.equal(canSyncMatchedProgress(journal,'7',true,null,true),true);
  assert.equal(canSyncMatchedProgress(journal,'8',true,null,true),false);
  journal.view={};
  assert.equal(canSyncMatchedProgress(journal,'7',true,null,true),false);
  assert.equal(canSyncMatchedProgress(journal,'7',true,'7',true),true);
  assert.equal(canSyncMatchedProgress(journal,'7',true,null,false),true);
});

test('跨库忽略占位空格和选项顺序，双向展示历史，付费空榜接收免费统计',()=>{
  const free={id:pair.publicId,type:'single',question:'选择（）。',options:['甲','乙'],rawAnswer:[0]};
  const paid={id:pair.privateId,type:'single',question:'选择( )',options:['乙','甲'],rawAnswer:[1]};
  const matches=matchSharedQuestions([paid],[free]);
  assert.deepEqual(matches[0].optionLetterMap,{A:'B',B:'A'});
  const pairs=buildMatchedQuestionProgressPairs({sourceQuestions:[free],privateQuestions:[paid],bankId:'bank',matches});
  assert.deepEqual(pairs,[pair]);
  for(const [from,to] of [[free,paid],[paid,free]]){
    const history=[{id:'a',questionId:from.id,action:'answer',isCorrect:false,userAnswer:'A'}];
    const view=subjectAttemptHistory(history,new Set([to.id]),pairs);
    assert.equal(view[0].questionId,to.id);
    assert.equal(view[0].userAnswer,undefined);
    assert.equal(history[0].questionId,from.id);
    assert.equal(mergeMatchedQuestionProgress({brushedIds:[from.id],history},pairs).brushedIds.has(to.id),true);
  }
  const rows=mergePrivateAndSharedRanking({sharedRows:[{questionId:free.id,errorCount:2,totalAttempts:3}],sourceQuestions:[free],matches,questionReferences:new Map([[paid.id,paid]])});
  assert.equal(rows[0].questionId,paid.id);
  assert.equal(rows[0].errorCount,2);
  assert.equal(matchSharedQuestions([{...paid,rawAnswer:[0]}],[free])[0].previousId,null);
  assert.equal(matchSharedQuestions([paid,{...paid,id:'PRV-bank-Q2'}],[free])[0].previousId,null);
});

test('引号与填空备选分隔符按格式处理，保留空位顺序、全部备选项及干扰项',()=>{
  const free={id:pair.publicId,type:'fill',question:'“主题”是（）。',options:['甲 / 乙'],rawAnswer:[0]};
  const paid={...free,id:pair.privateId,question:'主题是( )',options:['乙；甲']};
  const matched=(a,b)=>matchSharedQuestions([b],[a])[0].status==='matched';
  assert.ok(matched(free,paid));
  assert.equal(matchSharedQuestions([paid],[free])[0].optionLetterMap,undefined);
  assert.ok(!matched(free,{...paid,options:['甲']}));
  assert.ok(!matched({...free,question:'（）和（）',options:['甲；乙']},{...paid,question:'（）和（）'}));
  assert.ok(!matched({...free,type:'single',options:['甲','乙']},{...paid,type:'single',options:['甲','丙']}));
});
