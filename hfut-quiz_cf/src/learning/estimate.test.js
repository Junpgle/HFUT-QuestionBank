import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateLearning,recordPace,paceStage} from './estimate.js';
import {dailyPlan,dayStart,DAY,reviewForecast,todayQuestionIds} from './scheduler.js';

const now=dayStart('2026-12-12')+10*3600000;
const plan={startDay:'2026-12-12',exam:'2026-12-15',reserve:1,scope:'all'};
const ids=Array.from({length:400},(_,i)=>String(i));
const map=new Map(ids.map(id=>[id,{type:'single'}]));
const state={plan,cards:{},todayCounts:{}};
const todayIds=todayQuestionIds({ids,state,now});
const estimate=pace=>estimateLearning({todayIds,cards:{},plan,now,map,pace});

test('日配额只统计今天的新题，每题含初学和三次强化，速度采样不改变日配额',()=>{
  assert.equal(dailyPlan(ids,{},plan,now).remainingNew,200);
  assert.equal(todayIds.length,200);
  const pace={};
  assert.deepEqual(estimate(pace),{minutes:100,personal:false});
  for(let i=0;i<12;i++){
    recordPace(pace,'single',paceStage('intro'),3);
    recordPace(pace,'single',paceStage('recall'),1.8);
  }
  assert.deepEqual(estimate(pace),{minutes:28,personal:true});
  assert.equal(dailyPlan(ids,{},plan,now).remainingNew,200);
});

test('快速作答、异常值和题型隔离，少量样本不会直接取代默认时间',()=>{
  const pace={};
  for(const seconds of [0,0.1,NaN,Infinity,121])assert.equal(recordPace(pace,'single',0,seconds),false);
  recordPace(pace,'multiple',0,10);
  assert.equal(estimate(pace).minutes,100);
  recordPace(pace,'single',0,0.8);
  assert.equal(estimate(pace).personal,false);
  assert.ok(estimate(pace).minutes>90&&estimate(pace).minutes<100);
  for(let i=0;i<35;i++)recordPace(pace,'single',1,0.7);
  recordPace(pace,'single',1,110);
  assert.equal(pace['single:1'].length,30);
  assert.equal(estimate(pace).minutes,44);
});

test('按未完成的强化轮次估时，已完成和推迟到明天的卡片不占用今日时间',()=>{
  const cards={
    a:{phase:'learning',strengthCount:2,due:now},
    b:{phase:'review',lastReview:now-DAY,due:now},
    c:{phase:'learning',due:now,deferredDay:'2026-12-12'},
    d:{phase:'review',lastReview:now,due:now},
  };
  const pace={'single:1':Array(12).fill(30),'single:2':Array(12).fill(60)};
  const result=estimateLearning({todayIds:Object.keys(cards),cards,plan,now,map,pace});
  assert.deepEqual(result,{minutes:2,personal:true});
  assert.equal(estimateLearning({todayIds:['c','d'],cards,plan,now,map,pace}).minutes,0);
});

test('提前复习只在首次符合条件的日期出现，不重复计算原到期日',()=>{
  const cards={weak:{phase:'review',lastReview:now-DAY,stability:1,due:now+3*DAY,reps:2}};
  const counts=at=>reviewForecast(['weak'],cards,plan,at).days.map(d=>d.count);
  assert.deepEqual(counts(now),[0,0,1,0]);
  assert.deepEqual(counts(now+2*DAY),[1,0]);
});
