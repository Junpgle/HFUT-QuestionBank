import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchBankContribution} from './contribution-dispatch.js';
test('只请求固定仓库的 main 工作流，不传递投稿或用户信息',async()=>{
 const result=await dispatchBankContribution({QBANK_CONTRIBUTION_DISPATCH_TOKEN:'test-token'},async(url,options)=>{
  assert.equal(url,'https://api.github.com/repos/Junpgle/HFUT-QuestionBank/actions/workflows/bank-contributions.yml/dispatches');
  assert.equal(options.method,'POST');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer test-token');
  assert.deepEqual(JSON.parse(options.body),{ref:'main'});
  return {ok:true,status:204};
 });
 assert.equal(result,'requested');
});
test('未配置、权限错误及网络故障均保留手动兜底',async()=>{
 assert.equal(await dispatchBankContribution({},()=>assert.fail()),'manual');
 assert.equal(await dispatchBankContribution({QBANK_CONTRIBUTION_DISPATCH_TOKEN:'x'},async()=>({ok:false,status:403})),'manual');
 assert.equal(await dispatchBankContribution({QBANK_CONTRIBUTION_DISPATCH_TOKEN:'x'},async()=>{throw Error('network');}),'manual');
});
