import test from 'node:test';
import assert from 'node:assert/strict';
import {drainBankContributionQueue} from './bank-contribution-queue.mjs';
const job=(id,status)=>({id,status});
test('关闭旧 PR 后依次跳过无新增投稿，直到新 PR 进入审核',async()=>{
 let queue=[job('old','review'),job('duplicate','pending'),job('next','pending'),job('later','pending')],calls=[];
 const result=await drainBankContributionQueue({list:async()=>({items:queue.filter(x=>x.status!=='pending').concat(queue.filter(x=>x.status==='pending').slice(0,1))}),processJob:async j=>{calls.push(j.id);queue=queue.filter(x=>x!==j);if(j.id==='next'){queue.unshift(job(j.id,'review'));return true;}return false;}});
 assert.equal(result,'review');assert.deepEqual(calls,['old','duplicate','next']);assert.equal(queue.at(-1).id,'later');
});
test('已有待审 PR 时不领取下一份',async()=>{
 const calls=[];
 const result=await drainBankContributionQueue({list:async()=>({items:[job('open','review'),job('later','pending')]}),processJob:async j=>{calls.push(j.id);return true;}});
 assert.equal(result,'review');assert.deepEqual(calls,['open']);
});
test('空队列直接退出；处理失败向维护者报错，不吞掉异常',async()=>{
 assert.equal(await drainBankContributionQueue({list:async()=>({items:[]}),processJob:async()=>assert.fail()}),'empty');
 await assert.rejects(drainBankContributionQueue({list:async()=>({items:[job('pending','pending')]}),processJob:async()=>{throw Error('network');}}),/network/);
 await assert.rejects(drainBankContributionQueue({list:async()=>({items:[]}),processJob:async()=>false,deadline:0,now:()=>1}),/manual dispatch/);
});
