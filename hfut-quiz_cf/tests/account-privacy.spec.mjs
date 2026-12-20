import {test,expect} from '@playwright/test';
const base='http://127.0.0.1:4175';
async function setup(page,accepted=false,cachedVersion=null){
 const calls=[];
 let status={version:'2026-12-07-v4',accepted,accountAccepted:accepted,mode:accepted?'cloud':null,cloudSync:accepted,shareStats:accepted,state:accepted?'accepted':'outdated',consent:{policy_version:accepted?'2026-12-07-v4':'2026-11-29-v3',terms_accepted_at:'2026-11-29 01:00:00'}};
 await page.addInitScript(cachedVersion=>{localStorage.setItem('qbank_exam_reminder_dismissed','1');localStorage.setItem('auth_token','test-token');const user={id:1,username:'测试同学',email:'very-long-address-for-mobile-layout@example.test'};if(cachedVersion)user.privacy={version:cachedVersion,accepted:true,accountAccepted:true,mode:'cloud',cloudSync:true,shareStats:true,state:'accepted'};localStorage.setItem('user_info',JSON.stringify(user));},cachedVersion||null);
 await page.route('https://worker.junpgle.me/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  calls.push({path,method:req.method()});
  // 独立模拟应用版本接口，不返回隐私协议版本而误触发更新弹窗。
  if(path==='/api/SystemConfig')return route.fulfill({json:{success:true,value:'0.0.0'},headers});
  if(path==='/api/account/privacy'&&req.method()==='POST'){
   const b=req.postDataJSON();if(!status.accountAccepted){expect(b.consent).toBe(true);expect(b.transferConsent).toBe(true);}status={...status,accepted:true,accountAccepted:true,mode:b.mode,cloudSync:b.mode==='cloud',shareStats:b.shareStats,state:'accepted'};
  }
  if(path==='/api/account/privacy/withdraw'){const b=req.postDataJSON();expect(b.confirm).toBe(true);expect(b.scope).toBe('all');status={...status,accepted:false,state:'withdrawn'};}
  await route.fulfill({json:{success:true,...status},headers});
 });
 return calls;
}
test('首页快捷导航与全局导航均保留账号入口',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await setup(page,true);
 await page.goto(base+'/#/');
 const home=page.getByRole('navigation',{name:'首页快捷导航'});
 await expect(home).toBeVisible();
 const account=home.getByRole('link',{name:'账号',exact:true});
 await expect(account).toHaveAttribute('href','#/account');
 await account.click();
 await expect(page).toHaveURL(/#\/account/);
 await expect(page.getByRole('heading',{name:'账号与数据'})).toBeVisible();
 const nav=page.getByRole('navigation',{name:'主导航'});
 await expect(nav.getByRole('link',{name:'账号',exact:true})).toHaveAttribute('href','#/account');
 await expect(nav.getByRole('link',{name:'首页',exact:true})).toHaveAttribute('href','#/');
 await expect(nav.getByRole('link',{name:'题库',exact:true})).toHaveAttribute('href','#/square');
 await expect(nav.getByRole('link',{name:'关于',exact:true})).toHaveCount(0);
});

test('automatic redirect explains why; consent controls share one dialog on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await setup(page);
 await page.goto(base+'/#/report');
 await expect(page.getByRole('heading',{name:'为什么跳转到这里？'})).toBeVisible();
 await expect(page).toHaveURL(/reason=privacy/);
 await expect(page.locator('[data-app-nav] .app-nav-back')).toHaveCount(0);
 await expect(page.getByText('学习数据保存方式',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'查看并管理授权'}).click();
 const d=page.getByRole('dialog');await expect(d).toBeVisible();
 await expect(d.getByRole('button',{name:'保存授权设置'})).toBeDisabled();
 await expect(d.getByRole('radio')).toHaveCount(2);
 await d.getByRole('radio',{name:/启用云同步/}).check();
 await d.getByRole('checkbox').nth(0).check();await d.getByRole('checkbox').nth(1).check();
 await d.getByRole('button',{name:'保存授权设置'}).click();
 await expect(page.getByRole('heading',{name:'隐私授权已完成'})).toBeVisible();
 await expect(page.getByRole('link',{name:'继续学习'})).toHaveAttribute('href','#/report');
 const navBack=page.locator('[data-app-nav]').getByRole('button',{name:'返回原页面',exact:true});
 await expect(navBack).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await navBack.click();
 await expect(page).toHaveURL(/#\/report/);
});
test('manual account visit on desktop has no redirect notice, withdrawal and deletion dialogs',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await setup(page,true);await page.goto(base+'/#/account');
 await expect(page.locator('[data-app-nav]').getByRole('button',{name:'返回首页',exact:true})).toBeVisible();
 await expect(page.getByText('云同步',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'为什么跳转到这里？'})).toHaveCount(0);
 await page.getByRole('button',{name:'管理授权',exact:true}).click();
 const d=page.getByRole('dialog');await d.getByRole('radio',{name:/仅本地学习/}).check();await d.getByRole('button',{name:'保存授权设置'}).click();
 await expect(page.getByText('本地学习',{exact:true}).first()).toBeVisible();
 await page.getByRole('button',{name:'注销账号',exact:true}).click();
 await expect(d.getByRole('button',{name:'永久注销账号'})).toBeDisabled();
 await d.getByRole('button',{name:'取消'}).click();
 await expect(d).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('cached v3 consent is invalidated by v4 and forces online re-confirmation',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await setup(page,false,'2026-11-29-v3');
 await page.goto(base+'/#/');
 await expect(page.getByRole('heading',{name:'为什么跳转到这里？'})).toBeVisible();
 await expect(page).toHaveURL(/reason=privacy/);
 await page.getByRole('button',{name:'查看并管理授权'}).click();
 const dialog=page.getByRole('dialog');
 await dialog.getByRole('radio',{name:/仅本地学习/}).check();
 await expect(dialog.getByRole('checkbox').nth(2)).not.toBeChecked();
});

test('manual visit with outdated consent explains required action without claiming automatic navigation',async({page})=>{
 await page.setViewportSize({width:320,height:720});await setup(page);await page.goto(base+'/#/account');
 await expect(page.getByRole('heading',{name:'隐私协议需要确认'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'为什么跳转到这里？'})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('privacy status outage falls back to local learning, keeps online banks available, and pauses cloud sync',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const calls=[];
 await page.addInitScript(()=>{
  localStorage.setItem('auth_token','test-token');
  localStorage.setItem('user_info',JSON.stringify({id:1,username:'测试同学',email:'test@example.test',privacy:{version:'2026-12-07-v4',accepted:true,accountAccepted:true,mode:'cloud',cloudSync:true,shareStats:true,state:'accepted'}}));
  // 考前提醒会遮挡页面，这里视为已读。
  localStorage.setItem('qbank_exam_reminder_dismissed','1');
 });
 await page.route('https://worker.junpgle.me/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  calls.push({path,method:req.method()});
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  return route.fulfill({status:503,headers,body:JSON.stringify({error:'Worker 暂不可用'})});
 });
 await page.goto(base+'/#/');
 const notice=page.getByRole('status').filter({hasText:'在线题库仍可使用'});
 await expect(notice).toBeVisible();
 await expect(notice.getByRole('link',{name:'隐私政策'})).toHaveAttribute('href','#/privacy');
 await expect(page).not.toHaveURL(/reason=privacy/);
 await notice.getByRole('link',{name:'隐私政策'}).click();
 await expect(page.getByRole('heading',{name:'隐私政策'})).toBeVisible();
 expect(calls.some(x=>['/api/sync-all','/api/learning/exchange','/api/learning/events','/api/study-time/exchange','/api/site-sync/exchange'].includes(x.path))).toBe(false);
});

test('without cached consent, worker outage asks for local consent and remembers it across reloads',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const calls=[];
 await page.addInitScript(()=>{
  localStorage.setItem('auth_token','test-token');
  if(!localStorage.getItem('user_info'))localStorage.setItem('user_info',JSON.stringify({id:2,username:'离线同学',email:'offline@example.test'}));
 });
 await page.route('https://worker.junpgle.me/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  calls.push({path,method:req.method()});
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  return route.fulfill({status:503,headers,body:JSON.stringify({error:'Worker 暂不可用'})});
 });
 await page.goto(base+'/#/');
 const dialog=page.getByRole('dialog',{name:'离线授权确认'});
 await expect(dialog).toBeVisible();
 await expect(dialog.getByText(/在线题库仍可使用/)).toBeVisible();
 const accept=dialog.getByRole('button',{name:'同意并以本地模式继续'});
 await expect(accept).toBeDisabled();
 await dialog.getByRole('checkbox').check();
 await accept.click();
 await expect(dialog).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'HFUT 刷题系统'})).toBeVisible();
 await expect(page.getByRole('status').filter({hasText:'在线题库仍可使用'})).toHaveCount(0);
 const privacy=await page.evaluate(()=>JSON.parse(localStorage.getItem('user_info')).privacy);
 expect(privacy).toMatchObject({version:'2026-12-07-v4',accepted:true,mode:'local',cloudSync:false,shareStats:false,localOnly:true,source:'offline-local'});
 expect(privacy.accountAccepted).toBe(false);
 expect(calls.some(x=>['/api/sync-all','/api/learning/exchange','/api/learning/events','/api/study-time/exchange','/api/site-sync/exchange'].includes(x.path))).toBe(false);
 const reloadPrivacy=page.waitForResponse(r=>r.url().endsWith('/api/account/privacy')&&r.request().method()==='GET');
 await page.reload();
 await reloadPrivacy;
 await expect(page.getByRole('heading',{name:'HFUT 刷题系统'})).toBeVisible();
 await expect(page.getByRole('dialog',{name:'离线授权确认'})).toHaveCount(0);
 await expect(page.getByRole('status').filter({hasText:'在线题库仍可使用'})).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('user_info')).privacy)).toEqual(privacy);
 expect(calls.some(x=>['/api/sync-all','/api/learning/exchange','/api/learning/events','/api/study-time/exchange','/api/site-sync/exchange'].includes(x.path))).toBe(false);
});
test('current local-only consent survives an online server response that has no cloud consent record',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('auth_token','test-token');
  localStorage.setItem('user_info',JSON.stringify({id:3,username:'本地同学',privacy:{version:'2026-12-07-v4',accepted:true,accountAccepted:false,mode:'local',cloudSync:false,shareStats:false,state:'accepted',localOnly:true,source:'offline-local'}}));
 });
 await page.route('https://worker.junpgle.me/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(path==='/api/account/privacy')return route.fulfill({json:{success:true,version:'2026-12-07-v4',accepted:false,accountAccepted:false,state:'pending'},headers});
  return route.fulfill({status:503,headers,body:JSON.stringify({error:'temporarily unavailable'})});
 });
 const serverPrivacy=page.waitForResponse(r=>r.url().endsWith('/api/account/privacy')&&r.request().method()==='GET');
 await page.goto(base+'/#/');
 await serverPrivacy;
 await expect(page.getByRole('heading',{name:'HFUT 刷题系统'})).toBeVisible();
 await expect(page.getByRole('status').filter({hasText:'在线题库仍可使用'})).toHaveCount(0);
 await expect(page).not.toHaveURL(/reason=privacy/);
 await expect(page.getByRole('dialog',{name:'离线授权确认'})).toHaveCount(0);
 const privacy=await page.evaluate(()=>JSON.parse(localStorage.getItem('user_info')).privacy);
 expect(privacy).toMatchObject({accepted:true,localOnly:true,cloudSync:false,mode:'local'});
});


test('校园网授权请求一直无响应时可进入离线确认，未经核实不上传',async({page})=>{
 const calls=await setup(page,true);
 await page.addInitScript(()=>{
  const original=window.fetch.bind(window);
  window.fetch=(url,options)=>{
   if(String(url).endsWith('/api/account/privacy')&&options?.method==='GET'){
    return new Promise((_,reject)=>options.signal?.addEventListener('abort',()=>{
     window.privacyReadAborted=true;
     reject(options.signal.reason);
    },{once:true}));
   }
   return original(url,options);
  };
 });
 await page.goto(base+'/#/');
 const dialog=page.getByRole('dialog',{name:'离线授权确认'});
 await expect(dialog).toBeVisible({timeout:11000});
 expect(await page.evaluate(()=>window.privacyReadAborted)).toBe(true);
 await expect(dialog.getByRole('button',{name:'同意并以本地模式继续'})).toBeDisabled();
 expect(calls.some(x=>x.path==='/api/sync-all')).toBe(false);
});

test('无法核实云端授权时，已解锁且缓存为 lectures: [] 的私有题库仍显示在首页且不被清空',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 await page.addInitScript(()=>{
  localStorage.setItem('qbank_exam_reminder_dismissed','1');
  localStorage.setItem('auth_token','test-token');
  localStorage.setItem('user_info',JSON.stringify({id:1,username:'测试同学',email:'test@example.test',privacy:{version:'2026-12-07-v4',accepted:true,accountAccepted:true,mode:'cloud',cloudSync:true,shareStats:true,state:'accepted'}}));
  localStorage.setItem('hf_my_banks_v1:1',JSON.stringify({'private-offline-bank':true}));
  localStorage.setItem('qbank_private_subjects_v1:1',JSON.stringify([{
   id:'private-offline-bank',
   bankId:'offline-bank',
   privateBank:true,
   owner:false,
   role:'unlocked',
   name:'离线私有测试题库',
   shortName:'离线私有题库',
   category:'其他',
   description:'邀请码解锁 · 私有题库',
   icon:'🔒',
   questionCount:42,
   hasAiExplanation:false,
   version:1,
   lectures:[]
  }]));
 });
 await page.route('https://worker.junpgle.me/api/**',async route=>{
  const req=route.request();
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  return route.fulfill({status:503,headers,body:JSON.stringify({error:'Worker 暂不可用'})});
 });
 await page.goto(base+'/#/');
 await expect(page.getByRole('status').filter({hasText:'暂时无法核实云端授权，已暂停云同步。'})).toBeVisible();
 await expect(page.locator('[data-home-grid]').getByText('离线私有题库')).toBeVisible();
 const cached=await page.evaluate(()=>JSON.parse(localStorage.getItem('qbank_private_subjects_v1:1')||'[]'));
 expect(cached).toHaveLength(1);
 expect(cached[0]).toMatchObject({bankId:'offline-bank',version:1,lectures:[]});
});

test('云同步暂停提示条在常驻顶栏页面不与导航栏重叠，在首页保持贴顶',async({page})=>{
 const initScript=()=>{
  localStorage.setItem('qbank_exam_reminder_dismissed','1');
  localStorage.setItem('auth_token','test-token');
  localStorage.setItem('user_info',JSON.stringify({id:1,username:'测试同学',email:'test@example.test',privacy:{version:'2026-12-07-v4',accepted:true,accountAccepted:true,mode:'cloud',cloudSync:true,shareStats:true,state:'accepted'}}));
 };
 await page.addInitScript(initScript);
 await page.route('https://worker.junpgle.me/api/**',async route=>{
  const req=route.request();
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  return route.fulfill({status:503,headers,body:JSON.stringify({error:'Worker 暂不可用'})});
 });

 const notice=page.getByRole('status').filter({hasText:'暂时无法核实云端授权，已暂停云同步。'});
 const nav=page.locator('header[data-app-nav]');

 await page.setViewportSize({width:1440,height:900});
 await page.goto(base+'/#/square');
 await expect(notice).toBeVisible();
 await expect(nav).toBeVisible();
 const desktopBoxes=await page.evaluate(()=>{
  const n=document.querySelector('[data-consent-notice]').getBoundingClientRect();
  const h=document.querySelector('header[data-app-nav]').getBoundingClientRect();
  return {noticeTop:n.top,noticeBottom:n.bottom,navTop:h.top,navBottom:h.bottom};
 });
 expect(desktopBoxes.noticeTop).toBeGreaterThanOrEqual(desktopBoxes.navBottom);

 await page.setViewportSize({width:390,height:844});
 await page.goto(base+'/#/square');
 await expect(notice).toBeVisible();
 await expect(nav).toBeVisible();
 const mobileBoxes=await page.evaluate(()=>{
  const n=document.querySelector('[data-consent-notice]').getBoundingClientRect();
  const h=document.querySelector('header[data-app-nav]').getBoundingClientRect();
  return {noticeTop:n.top,noticeBottom:n.bottom,navTop:h.top,navBottom:h.bottom};
 });
 expect(mobileBoxes.noticeTop).toBeGreaterThanOrEqual(mobileBoxes.navBottom);

 await page.setViewportSize({width:1440,height:900});
 await page.goto(base+'/#/');
 await expect(notice).toBeVisible();
 const homeNoticeTop=await page.evaluate(()=>document.querySelector('[data-consent-notice]').getBoundingClientRect().top);
 expect(homeNoticeTop).toBeLessThan(20);
});
