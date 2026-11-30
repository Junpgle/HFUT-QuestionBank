import test from 'node:test';
import assert from 'node:assert/strict';
import {validateStudyDays,mergeStudyDay} from './study-time.js';
test('验证时间、科目、模式、日期，拒绝自定义题库云同步',()=>{
  const day=20000,start=day*86400,now=(start+100)*1000;
  const row={day,spans:[[start,start+20,'innovation','quiz']]};
  assert.deepEqual(validateStudyDays({days:[row],before:null},now),[row]);
  for(const spans of [[[start,start+20,'custom_1','quiz']],[[start,start+20,'innovation','bad']],[[start,start+200,'innovation','quiz']],[[start-1,start+20,'innovation','quiz']]])assert.throws(()=>validateStudyDays({days:[{day,spans}]},now));
  assert.throws(()=>validateStudyDays({days:[row,row]},now));
});
test('云端幂等合并及 CAS 竞争重试',async()=>{
  let row=null,fail=true;
  const db={prepare(sql){return {bind(...args){return {first:async()=>row,run:async()=>{
    if(fail){fail=false;return {meta:{changes:0}};}
    const payload=sql.startsWith('INSERT')?args[2]:args[0];row={payload,version:(row?.version||0)+1};return {meta:{changes:1}};
  }};}};}};
  const day=20000,s=day*86400;
  await mergeStudyDay(db,1,day,[[s,s+20,'innovation','quiz']]);
  const second=await mergeStudyDay(db,1,day,[[s+10,s+30,'innovation','quiz']]);
  assert.deepEqual(second.spans,[[s,s+30,'innovation','quiz']]);
  const version=row.version;await mergeStudyDay(db,1,day,[[s,s+20,'innovation','quiz']]);assert.equal(row.version,version);
});
