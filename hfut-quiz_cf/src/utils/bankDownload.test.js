import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBankSupplements} from './bankSupplements.js';

test('切换题库可取消补充题下载，不影响另一个题库的请求',async t=>{
    const first=new AbortController();
    const second=new AbortController();
    const subject={supplement:{file:'extra.json'}};
    const requests=t.mock.method(globalThis,'fetch',(_,options)=>new Promise((resolve,reject)=>{
        options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true});
    }));
    const load=controller=>loadBankSupplements({},subject,1,'no-cache',controller.signal);
    const a=load(first),b=load(second);
    first.abort();
    await assert.rejects(a,{name:'AbortError'});
    assert.equal(requests.mock.calls.length,2);
    assert.equal(requests.mock.calls[1].arguments[1].signal.aborted,false);
    second.abort();
    await assert.rejects(b,{name:'AbortError'});
    const base={1:[]};
    assert.equal(await loadBankSupplements(base,{},1),base);
    assert.equal(requests.mock.calls.length,2);
});
