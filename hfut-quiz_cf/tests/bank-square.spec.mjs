import {test, expect} from '@playwright/test';

test('从首页下方进入广场时从顶部浏览，标签可筛选', async ({page}) => {
    await page.setViewportSize({width:390,height:640});
    await page.goto('http://127.0.0.1:4175/#/');
    const square = page.getByRole('button', {name:/题库广场/});
    await expect(square).toBeVisible();
    await square.scrollIntoViewIfNeeded();
    await expect.poll(()=>page.evaluate(()=>document.getElementById('root').scrollTop)).toBeGreaterThan(0);
    await square.click();
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>document.getElementById('root').scrollTop)).toBe(0);
    const tag = page.getByRole('group',{name:'标签筛选'}).getByRole('button',{name:'慕课',exact:true});
    await tag.click();
    await expect(tag).toHaveAttribute('aria-pressed','true');
    await expect(page.getByRole('article')).toHaveCount(3);
    await expect(page.locator('main')).toHaveCSS('view-transition-name','card-bank-square');
    await page.getByRole('button',{name:'返回首页'}).click();
    await expect(square).toBeInViewport();
    await expect(square).toHaveCSS('view-transition-name','card-bank-square');
});


test('首页快捷操作按数据与设置收纳，菜单可切换和关闭', async ({page}) => {
    await page.setViewportSize({width:390,height:640});
    await page.goto('http://127.0.0.1:4175/#/');
    const data = page.getByRole('button',{name:'数据管理',exact:true});
    const settings = page.getByRole('button',{name:'设置',exact:true});
    await expect(data).toBeVisible();
    await expect(page.getByRole('button',{name:'强制刷新',exact:true})).toHaveCount(0);
    await data.click();
    await expect(page.getByRole('button',{name:'导出数据',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'云端备份',exact:true})).toBeDisabled();
    await settings.click();
    await expect(page.getByRole('button',{name:'导出数据',exact:true})).toHaveCount(0);
    await expect(page.getByRole('button',{name:'强制刷新',exact:true})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(settings).toHaveAttribute('aria-expanded','false');
    await expect(page.getByRole('button',{name:'强制刷新',exact:true})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});


test('学习通扩展草稿在游客登录前自动预览题量，不会自动提交',async({page})=>{
 await page.addInitScript(()=>sessionStorage.setItem('qbank_extension_contribution_v1',JSON.stringify({version:1,name:'测试课程',source:'学习通自测',receivedAt:Date.now(),questions:[{type:'judgment',question:'测试题',answer:false}]})));
 await page.goto('http://127.0.0.1:4175/#/?view=bank-square&contribute=extension');
 await expect(page.getByText('已收到扩展题库草稿（1 题），登录后继续投稿。')).toBeVisible();
 await expect(page.getByRole('button',{name:'登录并继续投稿'})).toBeVisible();
 await expect(page.getByRole('button',{name:'提交审核'})).toHaveCount(0);
});


test('移动端可从持久化存储恢复扩展投稿草稿',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('qbank_extension_contribution_v1',JSON.stringify({version:1,name:'手机测试课程',source:'学习通自测',receivedAt:Date.now(),questions:[{type:'judgment',question:'手机交接测试题',answer:false}]})));
 await page.goto('http://127.0.0.1:4175/#/?view=bank-square&contribute=extension');
 await expect(page.getByText('已收到扩展题库草稿（1 题），登录后继续投稿。')).toBeVisible();
});
test('移动端可从持久化存储恢复扩展自定义题库',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('qbank_extension_custom_v1',JSON.stringify({version:1,name:'手机自定义题库',source:'学习通自测',receivedAt:Date.now(),questions:[{type:'judgment',question:'手机导入测试题',options:[],answer:false,explanation:'',category:'全部题目'}]})));
 await page.goto('http://127.0.0.1:4175/#/?import=extension');
 await expect(page.getByRole('heading',{name:'从扩展导入自定义题库'})).toBeVisible();
 await expect(page.getByText('题目已交接至本页，确认后保存为个人题库，不会公开投稿')).toBeVisible();
 await expect(page.getByPlaceholder('例如：高等数学、大学物理')).toHaveValue('手机自定义题库');
});
test('全站安全区在非零顶部、底部及横屏侧边时只计算一次', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto('http://127.0.0.1:4175/#/');
    const root = page.locator('#root');
    await expect(page.getByRole('button',{name:/题库广场/})).toBeVisible();
    const applyInsets = async (top,right,bottom,left) => page.evaluate(([t,r,b,l]) => {
        for (const [side,value] of Object.entries({top:t,right:r,bottom:b,left:l})) {
            document.documentElement.style.setProperty('--qbank-safe-'+side,value+'px');
        }
    }, [top,right,bottom,left]);
    await applyInsets(59,0,34,0);
    await expect.poll(async()=>Math.round((await root.boundingBox()).y)).toBe(59);
    await expect.poll(async()=>Math.round((await root.boundingBox()).height)).toBe(751);
    await page.getByRole('button',{name:/题库广场/}).click();
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    await expect.poll(()=>root.evaluate(el=>el.scrollTop)).toBe(0);
    await page.setViewportSize({width:844,height:390});
    await applyInsets(0,59,21,59);
    await expect.poll(async()=>Math.round((await root.boundingBox()).x)).toBe(59);
    await expect.poll(async()=>Math.round((await root.boundingBox()).width)).toBe(726);
    await expect.poll(async()=>Math.round((await root.boundingBox()).height)).toBe(369);
    await page.evaluate(()=>{
        const overlay=document.createElement('div');
        overlay.className='fixed inset-0';
        overlay.id='safe-area-test-overlay';
        document.getElementById('root').append(overlay);
    });
    const overlay=page.locator('#safe-area-test-overlay');
    await expect.poll(async()=>Math.round((await overlay.boundingBox()).x)).toBe(59);
    await expect.poll(async()=>Math.round((await overlay.boundingBox()).width)).toBe(726);
    await expect.poll(async()=>Math.round((await overlay.boundingBox()).height)).toBe(369);
});


test('贡献题库两步弹窗支持窄屏和宽屏，保留扩展草稿及明确同意',async({page})=>{
 await page.setViewportSize({width:390,height:680});
 await page.addInitScript(()=>{
  localStorage.setItem('auth_token','test-token');
  localStorage.setItem('user_info',JSON.stringify({id:1,username:'测试同学'}));
  sessionStorage.setItem('qbank_extension_contribution_v1',JSON.stringify({version:1,name:'测试课程',source:'学习通自测',receivedAt:Date.now(),questions:[{type:'judgment',question:'测试题',answer:false}]}));
 });
 const submitted=[];
 await page.route('https://worker.junpgle.me/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  const privacy={version:'2026-11-29-v3',accepted:true,accountAccepted:true,mode:'cloud',cloudSync:true,shareStats:true,state:'accepted'};
  if(path==='/api/bank-contributions'&&req.method()==='POST'){submitted.push(req.postDataJSON());return route.fulfill({json:{success:true,id:'test'},headers});}
  await route.fulfill({json:{success:true,...privacy,privacy},headers});
 });
 await page.goto('http://127.0.0.1:4175/#/?view=bank-square&contribute=extension');
 const d=page.getByRole('dialog',{name:'贡献题库'});
 await expect(d).toBeVisible();
 await expect(d.getByRole('button',{name:'下一步'})).toBeEnabled();
 await expect(d.getByText('已载入学习通扩展草稿')).toBeVisible();
 await d.getByRole('button',{name:'查看前 5 题'}).click();
 await expect(d.getByText('1. 测试题')).toBeVisible();
 await d.getByRole('button',{name:/补充已有题库/}).click();
 await expect(d.getByRole('button',{name:'下一步'})).toBeDisabled();
 await d.getByRole('button',{name:/创建新题库/}).click();
 await d.getByRole('button',{name:'下一步'}).click();
 await expect(d.getByRole('button',{name:'提交审核'})).toBeDisabled();
 await expect(d.getByLabel('课程名称')).toHaveValue('测试课程');
 await expect(d.getByLabel('题目来源')).toHaveValue('学习通自测');
 const region=d.getByRole('region',{name:'投稿内容'});
 expect(await region.evaluate(el=>el.scrollHeight>el.clientHeight)).toBeTruthy();
 await expect(d.getByRole('button',{name:'提交审核'})).toBeInViewport();
 await page.setViewportSize({width:1366,height:768});
 await expect(d).toBeInViewport();
 expect(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
 await d.getByRole('button',{name:'上一步'}).click();
 await expect(d.getByText('已载入学习通扩展草稿')).toBeVisible();
 await d.getByRole('button',{name:'下一步'}).click();
 await d.getByLabel('分享授权或许可说明').fill('本人原创，允许公开分享');
 await d.getByRole('checkbox',{name:'匿名投稿'}).check();
 await d.getByRole('checkbox',{name:/我确认有权公开分享/}).check();
 await d.getByRole('checkbox',{name:/我单独同意/}).check();
 await d.getByRole('button',{name:'提交审核'}).click();
 await expect(d.getByRole('heading',{name:'投稿已提交'})).toBeVisible();
 expect(submitted).toHaveLength(1);
 expect(submitted[0].publishConsent).toBe(true);
 expect(submitted[0].contributor).toBe('');
 await d.getByRole('button',{name:'完成'}).click();
 await expect(d).toHaveCount(0);
});

test('题库广场并排展示公开投稿与私有题库，手机端自动上下排列',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://127.0.0.1:4175/#/');
 await page.getByRole('button',{name:/题库广场/}).click();
 const layout=page.getByRole('region',{name:'题库分享与管理'});
 await expect(layout).toBeVisible();
 await expect(layout.getByRole('button',{name:/贡献题库/})).toBeVisible();
 await expect(layout.getByRole('heading',{name:'私有题库'})).toBeVisible();
 const publicCard=layout.locator(':scope > *').nth(0);
 const privateCard=layout.locator(':scope > *').nth(1);
 const publicDesktop=await publicCard.boundingBox();
 const privateDesktop=await privateCard.boundingBox();
 expect(privateDesktop.x).toBeGreaterThan(publicDesktop.x);
 await page.setViewportSize({width:390,height:844});
 await expect.poll(async()=>{
  const a=await publicCard.boundingBox(),b=await privateCard.boundingBox();
  return Boolean(a&&b&&b.y>a.y);
 }).toBeTruthy();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
