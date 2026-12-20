import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../../public/recovery.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function fixture(online=true,validEntry=true){
  const calls=[];
  let click;
  const button={disabled:false,addEventListener:(name,fn)=>{assert.equal(name,'click');click=fn;}};
  const status={textContent:''};
  const scope='https://qbank.example/';
  const caches={keys:async()=>['workbox-precache-v2-'+scope,'workbox-precache-v2-'+scope+'other/','lazy-assets-cache','api-cache','personal-data'],delete:async name=>{calls.push(['delete',name]);return true;}};
  const location={href:scope+'recovery.html?__qbank_refresh=1',replace:url=>calls.push(['navigate',url])};
  vm.runInNewContext(script,{
    document:{getElementById:id=>id==='recover'?button:status},
    location,window:{caches},caches,URL,AbortController,setTimeout,clearTimeout,
    navigator:{serviceWorker:{getRegistration:async()=>({scope,unregister:async()=>{calls.push(['unregister']);return true;}})}},
    fetch:async(url,options)=>{assert.equal(new URL(url).pathname,'/safe.html');assert.equal(options.cache,'no-store');calls.push(['probe']);return {ok:online,headers:{get:()=> 'text/html'},text:async()=>validEntry?'<html data-qbank-safe>':'<html>'};},
    console:{error:()=>{}},
  });
  return {click,calls,button,status,scope};
}

test('独立恢复页面先验证网络、注销 SW、仅清理应用资源，再导航',async()=>{
  const f=fixture();await f.click();
  assert.deepEqual(f.calls.slice(0,5),[['probe'],['unregister'],['delete','workbox-precache-v2-'+f.scope],['delete','lazy-assets-cache'],['delete','api-cache']]);
  const [action,destination]=f.calls[5];
  assert.equal(action,'navigate');
  const url=new URL(destination);
  assert.equal(url.pathname,'/safe.html');
  assert.equal(url.hash,'#/');
  assert.ok(url.searchParams.has('__qbank_refresh'));
});

test('离线时不删除缓存或学习数据，也不跳转',async()=>{
  const f=fixture(false);await f.click();
  assert.deepEqual(f.calls,[['probe']]);
  assert.equal(f.button.disabled,false);
  assert.match(f.status.textContent,/安全启动失败/);
});

test('安全入口返回普通首页时不删除缓存或跳转',async()=>{
  const f=fixture(true,false);await f.click();
  assert.deepEqual(f.calls,[['probe']]);
  assert.equal(f.button.disabled,false);
  assert.match(f.status.textContent,/无法获取独立安全入口/);
});
