import test from 'node:test';
import assert from 'node:assert/strict';
import {loadPrivateBankOfflineFirst} from './privateBankOfflineFirst.js';

function fixture({offlineVersion=5,offlineError=null,onlineError=null}={}){
  const calls=[];
  const worker={
    async loadOffline(userId){calls.push('offline');assert.equal(userId,7);if(offlineError)throw offlineError;return {summary:{version:offlineVersion,questionCount:20},bank:{bankId:'alpha',version:offlineVersion},leaseExpiresAt:12345};},
    async createReadSession(){calls.push('session');return {sessionId:'session',clientPublicKey:'key',deviceId:'device'};},
    async load(response){calls.push('decrypt');assert.equal(response.bank.version,5);return {version:5,questionCount:20};},
    async getOfflineStatus(){calls.push('offlineStatus');return {offlineReady:true};},
    async clearOffline(){calls.push('clear');}
  };
  const options={worker,userId:7,bankId:'alpha',expectedVersion:5,async getOnlineSession(){calls.push('network');if(onlineError)throw onlineError;return {bank:{bankId:'alpha',version:5}};}};
  return {calls,options};
}

test('有效的本机授权直接进入，完全不等待在线会话',async()=>{
  const {calls,options}=fixture();
  options.getOnlineSession=()=>{throw new Error('有效离线授权时不允许调用在线会话');};
  const result=await loadPrivateBankOfflineFirst(options);
  assert.deepEqual(calls,['offline']);
  assert.equal(result.usedOffline,true);
  assert.equal(result.offlineLeaseExpiresAt,12345);
});

test('缺少或过期离线授权时才联网下载',async()=>{
  for(const offlineError of [new Error('没有缓存'),new Error('授权已过期')]){
    const {calls,options}=fixture({offlineError});
    const result=await loadPrivateBankOfflineFirst(options);
    assert.deepEqual(calls,['offline','session','network','decrypt','offlineStatus']);
    assert.equal(result.usedOffline,false);
  }
});

test('已知本地题库版本过旧时联网更新，不以过期题库冒充新版',async()=>{
  const {calls,options}=fixture({offlineVersion:4});
  const result=await loadPrivateBankOfflineFirst(options);
  assert.equal(result.summary.version,5);
  assert.equal(result.usedOffline,false);
  assert.deepEqual(calls,['offline','session','network','decrypt','offlineStatus']);
});

test('服务器明确拒绝授权时清除离线副本',async()=>{
  const {calls,options}=fixture({offlineError:new Error('过期'),onlineError:Object.assign(new Error('无权访问'),{status:404})});
  await assert.rejects(loadPrivateBankOfflineFirst(options),/无权访问/);
  assert.deepEqual(calls,['offline','session','network','clear']);
});

test('切换题库后不继续发起网络请求',async()=>{
  const {calls,options}=fixture({offlineError:new Error('无缓存')});
  options.isCurrent=()=>calls.length===0;
  await assert.rejects(loadPrivateBankOfflineFirst(options),/取消/);
  assert.deepEqual(calls,['offline']);
});
