import {chromium, expect} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile, readdir, stat, mkdir} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import assert from 'node:assert/strict';

const [oldArg, newArg, oldVersion, newVersion, requireRefresh='true'] = process.argv.slice(2);
assert.ok(oldArg && newArg && oldVersion && newVersion, 'Usage: node tests/pwa-upgrade.mjs OLD_DIST NEW_DIST OLD_VERSION NEW_VERSION');
const oldDir=resolve(oldArg), newDir=resolve(newArg);
const output=resolve('test-results/pwa-upgrade');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
let activeDir=oldDir;
let blockNormalAssets=false;
let corruptPath='';
let servedCorruptAsset=false;
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(pathname==='/__pwa_fixture'){
      res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><title>PWA fixture</title>');return;
    }
    if(pathname===corruptPath){
      servedCorruptAsset=true;
      res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});
      res.end('<!doctype html><title>错误回退页面</title>');return;
    }
    if(blockNormalAssets && pathname.startsWith('/assets/')){
      res.writeHead(503,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('Simulated normal asset failure');return;
    }
    const file=resolve(activeDir,'.'+(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(activeDir+sep)||!(await stat(file)).isFile())throw Error('not found');
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':pathname.startsWith('/assets/')?(activeDir===oldDir?'public, max-age=31536000, immutable':'no-cache, must-revalidate'):'no-store'});
    res.end(body);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
});
const oldWorker=await readFile(resolve(oldDir,'sw.js'),'utf8');
const newWorker=await readFile(resolve(newDir,'sw.js'),'utf8');
const changed=oldWorker!==newWorker;
// 兼容重新部署旧版时的自动接管策略。
const manualUpdates=newWorker.includes('SKIP_WAITING');
const entry=async dir=>{
  const html=await readFile(resolve(dir,'index.html'),'utf8');
  const match=html.match(/<script[^>]+src="([^"]+\.js)"/);
  assert.ok(match,'Missing Vite entry');
  return match[1];
};
const oldEntry=await entry(oldDir), newEntry=await entry(newDir);
if(oldVersion!==newVersion)assert.ok(changed,'Different releases must have different SW manifests');
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const base='http://127.0.0.1:'+server.address().port+'/';
let browser,context,page;
const errors=[], requestFailures=[], workerMessages=[];
const subject='custom_pwa_ci', qid=subject+'-Q1', bankKey='hf_question_bank_'+subject;
const bank={'1':[{id:qid,type:'single',question:'PWA 本地题库保留测试',options:['甲','乙'],rawAnswer:[0],category:'测试章节'}]};
const stored={
  app_brushedIds:[qid],
  app_favoriteIds:[qid],
  custom_subjects_list:[{id:subject,name:'PWA 升级测试题库',isCustom:true,questionCount:1,lectures:[{id:1,name:'测试章节'}]}],
  [bankKey]:bank,
};
const checkStorage=async()=>{
  const data=await page.evaluate(async(keys)=>{
    const db=await new Promise((ok,fail)=>{
      const req=indexedDB.open('localforage');req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
    });
    try{
      const values=await Promise.all(keys.map(key=>new Promise((ok,fail)=>{
        const req=db.transaction('keyvaluepairs').objectStore('keyvaluepairs').get(key);
        req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
      })));
      return Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
    }finally{db.close();}
  },Object.keys(stored));
  assert.ok(data.app_brushedIds?.includes(qid),'学习进度丢失');
  assert.ok(data.app_favoriteIds?.includes(qid),'收藏丢失');
  assert.ok(data.custom_subjects_list?.some(s=>s.id===subject),'自定义课程丢失');
  assert.deepEqual(data[bankKey],bank,'自定义题库内容丢失');
  assert.equal(await page.evaluate(()=>localStorage.getItem('pwa-ci-sentinel')),'keep','localStorage 被清空');
};
const home=async version=>{
  // 添加无业务含义的 hash 查询参数，明确进入题库根路由并绕过游客首次访问介绍页的分流。
  // PWA 测试关注的是同源升级和本地数据保留，不测试首次访问落地页策略。
  const homeHeading=page.locator('h1:visible').filter({hasText:'HFUT 刷题系统'}).first();
  await expect(homeHeading).toBeVisible({timeout:20000});
  await expect(page.getByText('v'+version,{exact:true})).toBeVisible({timeout:20000});
  await expect(page.getByText('PWA 升级测试题库',{exact:true})).toBeVisible({timeout:20000});
  await expect(page.getByText(/页面不存在或加载失败|应用资源加载失败|页面运行异常/)).toHaveCount(0);
};
// A newly installed worker need not control the initial document until a full navigation.
const waitForControl=async()=>{
  await page.waitForFunction(async()=>{
    const registration=await navigator.serviceWorker.getRegistration();
    return registration?.active?.state==='activated';
  },{},{timeout:30000});
  if(!await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))){
    await page.reload({waitUntil:'domcontentloaded',timeout:15000});
  }
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:30000});
};
const report=async()=>{
  await page.goto(base+'#/report');
  await expect(page.getByText('学习数据报表',{exact:true})).toBeVisible({timeout:20000});
  await expect(page.getByText(/页面不存在或加载失败|应用资源加载失败|页面运行异常/)).toHaveCount(0);
};
try{
  // A loopback-only proxy prevents even service-worker-owned requests from hitting production.
  browser=await chromium.launch({headless:true,args:['--proxy-server=http://127.0.0.1:1']});
  context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});
  await context.tracing.start({screenshots:true,snapshots:true,sources:true});
  page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'||/service worker|workbox/i.test(m.text()))workerMessages.push(m.text());});
  page.on('requestfailed',r=>{if(r.url().startsWith(base))requestFailures.push(r.url()+' '+r.failure()?.errorText);});
  context.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)requestFailures.push(r.status()+' '+r.url());});
  await page.goto(base+'__pwa_fixture');
  await page.evaluate(async data=>{
    localStorage.setItem('pwa-ci-sentinel','keep');
    const db=await new Promise((ok,fail)=>{
      const req=indexedDB.open('localforage',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('keyvaluepairs');
      req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
    });
    try{
      await new Promise((ok,fail)=>{
        const tx=db.transaction('keyvaluepairs','readwrite');
        for(const [key,value] of Object.entries(data))tx.objectStore('keyvaluepairs').put(value,key);
        tx.oncomplete=ok;tx.onerror=()=>fail(tx.error);
      });
    }finally{db.close();}
  },stored);
  await page.goto(base+'#/?pwa=upgrade-test');
  await home(oldVersion);
  await waitForControl();
  await home(oldVersion);
  await checkStorage();

  // The root document must be recoverable from the precache if the network drops.
  await context.setOffline(true);
  await page.goto(base+'#/?pwa=offline-root-check',{waitUntil:'domcontentloaded',timeout:15000});
  await home(oldVersion);
  await context.setOffline(false);
  // Record the actual controller replacement in the SAME tab. It survives an auto reload.
  await page.evaluate(()=>{
    sessionStorage.removeItem('pwa-ci-controller-changed');
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      sessionStorage.setItem('pwa-ci-controller-changed','yes');
    },{once:true});
  });
  // Leave the old homepage open and do not prime the report's lazy import.
  // 直接核对旧分包，避免浏览器缓存掩盖发布包漏文件。
  activeDir=newDir;
  for(const name of await readdir(resolve(oldDir,'assets'))){
    if(!/\.(js|css)$/.test(name))continue;
    const previous=await readFile(resolve(oldDir,'assets',name));
    const published=await readFile(resolve(newDir,'assets',name));
    assert.ok(previous.equals(published),'旧版分包缺失或同名内容变化：'+name);
  }
  await report();
  await page.goto(base+'#/?pwa=upgrade-test');
  if(changed && manualUpdates){
    await home(oldVersion);
    await page.evaluate(async()=>{
      window.originalController=navigator.serviceWorker.controller;
      const registration=await navigator.serviceWorker.getRegistration();
      await registration.update();
    });
    await page.waitForFunction(async()=>{
      const registration=await navigator.serviceWorker.getRegistration();
      return registration?.waiting?.state==='installed';
    },null,{timeout:45000});
    await page.evaluate(async()=>{
      document.dispatchEvent(new Event('visibilitychange'));
      await (await navigator.serviceWorker.getRegistration()).update();
    });
    assert.ok(await page.evaluate(()=>window.originalController &&
      window.originalController===navigator.serviceWorker.controller &&
      !sessionStorage.getItem('pwa-ci-controller-changed')),'后台更新中断了旧页面');
    await checkStorage();
    // 模拟手动升级的联网导航，由新页面决定何时激活，测试不发送 SKIP_WAITING。
    await page.goto(base+'?__qbank_refresh='+Date.now()+'#/?pwa=upgrade-test');
    await home(newVersion);
  }else if(changed){
    await page.evaluate(async()=>{
      const registration=await navigator.serviceWorker.getRegistration();
      if(!registration)throw Error('Missing SW registration during upgrade');
      await registration.update();
    }).catch(error=>{
      // vite-plugin-pwa autoUpdate may reload the document as the worker takes over.
      if(!/Execution context was destroyed|navigation/i.test(String(error)))throw error;
    });
  }
  // A completed install is insufficient: the new worker must actually take over.
  // Never send SKIP_WAITING from the test or close the old tab to mask a waiting worker.
  if(changed){
    await expect.poll(async()=>{
      try{
        return await page.evaluate(async manualUpdates=>{
          const registration=await navigator.serviceWorker.getRegistration();
          return (manualUpdates || sessionStorage.getItem('pwa-ci-controller-changed')==='yes') &&
            registration?.active?.state==='activated' && !registration.installing && !registration.waiting &&
            navigator.serviceWorker.controller===registration.active;
        },manualUpdates);
      }catch{return false;}
    },{timeout:45000,message:'Updated service worker must activate and claim the existing tab'}).toBe(true);
  }
  // If the entry changed, require the new SW precache to contain it before reload.
  if(oldEntry!==newEntry){
    await page.waitForFunction(async ([previous,current])=>{
      const oldPath=new URL(previous,location.href).pathname;
      const newPath=new URL(current,location.href).pathname;
      const paths=[];
      for(const name of await caches.keys()){
        if(!name.startsWith('workbox-precache-'))continue;
        paths.push(...(await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname));
      }
      return paths.includes(newPath)&&!paths.includes(oldPath);
    },[oldEntry,newEntry],{timeout:30000});
  }
  // The new page must load without clearing site data or switching browser context.
  await page.reload({waitUntil:'domcontentloaded',timeout:15000});
  await home(newVersion);
  assert.ok(await page.evaluate(entry=>[...document.scripts].some(s=>s.src===new URL(entry,location.href).href),newEntry),'New entry was not loaded');
  await waitForControl();
  await checkStorage();
  // 禁止普通资源回源，验证新 SW 已为后续懒加载提供可用文件。
  blockNormalAssets=true;
  try{
    await report();
  }finally{
    blockNormalAssets=false;
  }
  // Test the error-page refresh control on a deliberately invalid route.
  if(requireRefresh==='true'){
  await page.goto(base+'#/__pwa_invalid_route');
  await expect(page.getByRole('button',{name:'强制升级',exact:true})).toBeVisible();
  const navigation=page.waitForNavigation({waitUntil:'domcontentloaded',timeout:20000});
  await page.getByRole('button',{name:'强制升级',exact:true}).click();
  await navigation;
  await page.goto(base+'#/?pwa=upgrade-test');
  await home(newVersion);
  await checkStorage();
  }
  // Exercise the independent recovery page with the normal asset URLs broken.
  // Old releases did not include the generated safe entry.
  if(await stat(resolve(newDir,'safe.html')).then(()=>true,()=>false)){
    await page.goto(base+'recovery.html?__qbank_refresh='+Date.now());
    await expect(page.getByRole('button',{name:'安全启动（保留学习数据）'})).toBeVisible();
    blockNormalAssets=true;
    await page.getByRole('button',{name:'安全启动（保留学习数据）'}).click();
    await page.waitForURL(/\/safe\.html/);
    // 安全启动页同样保留游客落地页分流；用测试查询参数明确进入题库根路由。
    await page.goto(base+'safe.html#/?pwa=upgrade-test');
    await home(newVersion);
    await expect(page.getByText(/安全启动模式/)).toBeVisible();
    await checkStorage();
    assert.ok(await page.evaluate(()=>[...document.scripts].some(s=>s.src.includes('/recovery-assets/'))),'Independent module graph was not loaded');
    await expect.poll(()=>page.evaluate(async()=>Boolean(await navigator.serviceWorker.getRegistration())),{timeout:15000}).toBe(false);
  }
  // 使用全新浏览器缓存模拟 CDN 错误地将 HTML 标为 200 JavaScript。
  // 历史发布包没有资源完整性校验，手动重新部署旧版本时跳过此断言。
  if(newWorker.includes('sha256-')){
    blockNormalAssets=false;
    corruptPath=new URL(newEntry,base).pathname;
    const isolated=await browser.newContext({serviceWorkers:'allow'});
    try{
      const probe=await isolated.newPage();
      await probe.goto(base+'__pwa_fixture');
      const state=await probe.evaluate(async()=>{
        const registration=await navigator.serviceWorker.register('/sw.js');
        const worker=registration.installing||registration.waiting||registration.active;
        return new Promise(resolve=>{
          const check=()=>{
            if(['redundant','installed','activated'].includes(worker.state))resolve(worker.state);
          };
          worker.addEventListener('statechange',check);
          setTimeout(()=>resolve('timeout'),30000);
          check();
        });
      });
      assert.ok(servedCorruptAsset,'未触发损坏文件请求');
      assert.equal(state,'redundant','包含错误脚本的离线包不应安装成功');
    }finally{
      await isolated.close();
    }
  }
  assert.deepEqual(errors,[],'Unexpected uncaught browser errors');
  console.log('PWA upgrade passed: '+oldVersion+' -> '+newVersion+'; same-origin SW, home, report, forced refresh, local data');
}catch(error){
  await mkdir(output,{recursive:true});
  if(page){
    await page.screenshot({path:resolve(output,'failure.png'),fullPage:true}).catch(()=>{});
    console.error('Current URL:',page.url(),'Page errors:',errors,'Local request failures:',requestFailures,'Worker messages:',workerMessages);
    console.error('SW state:',await page.evaluate(async()=>({controllerChanged:sessionStorage.getItem('pwa-ci-controller-changed'),registrations:(await navigator.serviceWorker.getRegistrations()).map(r=>({scope:r.scope,installing:r.installing?.state,waiting:r.waiting?.state,active:r.active?.state})),controller:navigator.serviceWorker.controller?.scriptURL,cacheNames:await caches.keys()})).catch(e=>String(e)));
  }
  if(context)await context.tracing.stop({path:resolve(output,'trace.zip')}).catch(()=>{});
  throw error;
}finally{
  if(browser)await browser.close();
  await new Promise(ok=>server.close(ok));
}
