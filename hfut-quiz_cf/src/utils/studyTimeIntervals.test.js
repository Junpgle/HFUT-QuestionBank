import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeSpans,eligibleSpan,splitSpan,summarizeStudyTime,recentDays,formatStudyTime,validSpan} from './studyTimeIntervals.js';
test('同一时间跨标签页或设备只累计一次，重放与并发合并稳定',()=>{
  const a=[[100,200,'a','quiz']],b=[[150,250,'b','memorize']],c=[[160,180,'a','favorites']];
  const m=mergeSpans(a,b,c);assert.equal(m.reduce((n,x)=>n+x[1]-x[0],0),150);
  assert.deepEqual(m,mergeSpans(c,b,a,a));assert.deepEqual(m,mergeSpans(mergeSpans(a,b),c));
  assert.deepEqual(mergeSpans(a,a),a);
});
test('前台、空闲、切后台与系统暂停的时间边界',()=>{
  assert.deepEqual(eligibleSpan(1000,11000,1000,true),[1000,11000]);
  assert.equal(eligibleSpan(1000,11000,1000,false),null);
  assert.deepEqual(eligibleSpan(299000,310000,0,true),[299000,300000]);
  assert.equal(eligibleSpan(310000,320000,0,true),null);
  assert.deepEqual(eligibleSpan(0,60000,0,true),[0,15000]);
  assert.equal(eligibleSpan(2000,1000,0,true),null);
});
test('跨午夜按 UTC 日分片，并以本地日历正确汇总',()=>{
  const pieces=splitSpan(86395000,86405000,'innovation','quiz');assert.equal(pieces.length,2);
  for(const [day,x] of pieces)assert.ok(validSpan(x,day));
  const local=new Date(2026,11,1,0,0,0).getTime();
  const rows={};for(const [day,x] of splitSpan(local-5000,local+5000,'innovation','quiz'))(rows[day]??=[]).push(x);
  const result=summarizeStudyTime(rows);assert.equal(result.total,10);
  assert.equal(result.days['2026-11-30'].total,5);assert.equal(result.days['2026-12-01'].modes.quiz,5);
  assert.equal(recentDays(7,local).at(-1),'2026-12-01');assert.equal(formatStudyTime(3601),'1 小时');
});
