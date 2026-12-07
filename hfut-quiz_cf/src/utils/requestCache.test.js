import test from 'node:test';
import assert from 'node:assert/strict';
import {createTimedRequestCache} from './requestCache.js';

test('coalesces concurrent requests and reuses a fresh result until the TTL expires',async()=>{
 let now=1000,calls=0,resolveFirst;
 const cache=createTimedRequestCache(500,()=>now);
 const loader=()=>{calls++;return new Promise(resolve=>{resolveFirst=resolve;});};
 const first=cache.get('user:1',loader);
 const concurrent=cache.get('user:1',loader);
 assert.equal(first,concurrent);
 assert.equal(calls,0);
 await Promise.resolve();
 assert.equal(calls,1);
 resolveFirst({banks:['alpha']});
 const [a,b]=await Promise.all([first,concurrent]);
 assert.equal(a,b);
 const cached=await cache.get('user:1',async()=>{calls++;return null;});
 assert.equal(cached,a);
 assert.equal(calls,1);
 now=1500;
 const refreshed=await cache.get('user:1',async()=>{calls++;return {banks:['beta']};});
 assert.deepEqual(refreshed,{banks:['beta']});
 assert.equal(calls,2);
});

test('isolates cache keys and lets invalidation prevent an older in-flight result from repopulating the cache',async()=>{
 let now=10,resolveOld;
 const cache=createTimedRequestCache(1000,()=>now);
 const old=cache.get('user:1',()=>new Promise(resolve=>{resolveOld=resolve;}));
 const other=await cache.get('user:2',async()=>['other']);
 cache.invalidate('user:1');
 const fresh=await cache.get('user:1',async()=>['fresh']);
 resolveOld(['stale']);
 await old;
 assert.deepEqual(other,['other']);
 assert.deepEqual(fresh,['fresh']);
 assert.deepEqual(await cache.get('user:1',async()=>['wrong']),['fresh']);
});
