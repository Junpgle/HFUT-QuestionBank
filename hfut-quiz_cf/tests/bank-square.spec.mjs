import {test, expect} from '@playwright/test';

const mockSignedInApi = async (page, {cloudSync = true} = {}) => {
    // 预先标记考前提醒为已读，避免弹窗遮挡后续操作。
    await page.addInitScript(()=>{localStorage.setItem('auth_token','test-token');localStorage.setItem('user_info',JSON.stringify({id:1,username:'测试同学'}));localStorage.setItem('qbank_exam_reminder_dismissed','1');});
    await page.route('https://worker.junpgle.me/api/**',async route=>{
        const req=route.request();
        const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
        if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
        const privacy={version:'2026-11-29-v3',accepted:true,accountAccepted:true,mode:cloudSync?'cloud':null,cloudSync,shareStats:cloudSync,state:'accepted'};
        await route.fulfill({json:{success:true,...privacy,privacy},headers});
    });
};

test('首页导航初始位于 Hero 下方，滚出视口后吸附顶部，桌面端与内容容器对齐', async ({page}) => {
    await page.setViewportSize({width:1440,height:900});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');
    const navBar=page.locator('[data-app-nav]');
    const anchor=page.locator('[data-app-nav-anchor]');
    const primary=page.locator('.app-nav-primary');
    const tools=page.locator('.app-nav-tools');
    await expect(primary).toBeVisible();
    await expect(tools).toBeVisible();
    await expect(anchor).toHaveCount(1);

    const initial=await page.evaluate(()=>{
        const nav=document.querySelector('[data-app-nav]');
        const anchor=document.querySelector('[data-app-nav-anchor]');
        const primary=document.querySelector('.app-nav-primary');
        const tools=document.querySelector('.app-nav-tools');
        const content=document.querySelector('#root [data-home-hero] .app-container');
        const navRect=nav.getBoundingClientRect();
        const anchorRect=anchor.getBoundingClientRect();
        const primaryRect=primary.getBoundingClientRect();
        const toolsRect=tools.getBoundingClientRect();
        const contentRect=content.getBoundingClientRect();
        const style=getComputedStyle(content);
        return {
            navTop:navRect.top,
            anchorTop:anchorRect.top,
            scrolled:nav.dataset.scrolled,
            navLeft:primaryRect.left,
            navRight:primaryRect.right,
            toolsLeft:toolsRect.left,
            toolsRight:toolsRect.right,
            contentLeft:contentRect.left+parseFloat(style.paddingLeft),
            contentRight:contentRect.right-parseFloat(style.paddingRight),
        };
    });
    expect(initial.navTop).toBeGreaterThan(100);
    expect(Math.abs(initial.navTop-initial.anchorTop)).toBeLessThanOrEqual(1);
    expect(initial.scrolled).toBe('false');
    expect(Math.abs(initial.navLeft-initial.contentLeft)).toBeLessThanOrEqual(1);
    expect(initial.navRight).toBeLessThan(initial.toolsLeft);
    expect(initial.toolsRight).toBeLessThanOrEqual(initial.contentRight+1);

    // 占位完全滚出视口后，同一组导航吸附到屏幕顶部。
    await page.evaluate(()=>{
        const root=document.getElementById('root');
        const rect=document.querySelector('[data-app-nav-anchor]').getBoundingClientRect();
        root.scrollTo({top:root.scrollTop+rect.bottom+4,behavior:'auto'});
    });
    await expect(navBar).toHaveAttribute('data-scrolled','true');
    const floatingTop=await navBar.evaluate(el=>el.getBoundingClientRect().top);
    expect(floatingTop).toBeLessThanOrEqual(2);

    // 向上回到首页顶部，导航应回到 Hero 下方，而不是继续悬浮。
    await page.evaluate(()=>document.getElementById('root').scrollTo({top:0,behavior:'auto'}));
    await expect(navBar).toHaveAttribute('data-scrolled','false');
    const returned=await page.evaluate(()=>({
        navTop:document.querySelector('[data-app-nav]').getBoundingClientRect().top,
        anchorTop:document.querySelector('[data-app-nav-anchor]').getBoundingClientRect().top,
    }));
    expect(Math.abs(returned.navTop-returned.anchorTop)).toBeLessThanOrEqual(1);

    // 手机端仍保留两个独立区域，主导航收缩时在自身范围内滚动，不撑宽页面。
    await page.setViewportSize({width:390,height:844});
    await expect(primary).toBeVisible();
    await expect(tools).toBeVisible();
    const mobile=await page.evaluate(()=>{
        const a=document.querySelector('.app-nav-primary').getBoundingClientRect();
        const b=document.querySelector('.app-nav-tools').getBoundingClientRect();
        return {primaryRight:a.right,toolsLeft:b.left,toolsRight:b.right,scrollWidth:document.documentElement.scrollWidth,innerWidth};
    });
    expect(mobile.primaryRight).toBeLessThanOrEqual(mobile.toolsLeft);
    expect(mobile.toolsRight).toBeLessThanOrEqual(mobile.innerWidth);
    expect(mobile.scrollWidth).toBeLessThanOrEqual(mobile.innerWidth);
});
test('题库广场支持搜索筛选与添加到首页，添加结果在首页持久保留', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');

    const homeCards=page.locator('[data-home-grid] > [role="button"]');
    await expect(page.locator('[data-home-grid]')).toBeVisible();
    const initialCount=await homeCards.count();

    // 内置题库不再通过收藏管理：首页只展示用户明确添加的题库。
    await page.getByRole('button',{name:'题库广场',exact:true}).click();
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    const tag=page.getByRole('group',{name:'标签筛选'}).getByRole('button',{name:'慕课',exact:true});
    await tag.click();
    await expect(tag).toHaveAttribute('aria-pressed','true');

    const addButton=page.getByRole('button',{name:/^添加到首页：/}).first();
    await expect(addButton).toBeVisible();
    const addedLabel=await addButton.getAttribute('aria-label');
    await addButton.click();
    await expect(page.getByRole('button',{name:addedLabel.replace('添加到首页：','移出首页：')})).toBeVisible();

    // 返回首页后，题库卡片数量增加；刷新后仍然保留。
    await page.getByRole('button',{name:'返回首页',exact:true}).click();
    await expect(page.locator('[data-home-grid]')).toBeVisible();
    await expect(homeCards).toHaveCount(initialCount+1);
    await page.reload();
    await expect(page.locator('[data-home-grid]')).toBeVisible();
    await expect(homeCards).toHaveCount(initialCount+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('首页快捷操作按数据与设置收纳，菜单可切换和关闭', async ({page}) => {
    await page.setViewportSize({width:390,height:640});
    // 未启用云同步时，备份项应禁用，本地导入导出仍可用。
    await mockSignedInApi(page, {cloudSync: false});
    await page.goto('http://127.0.0.1:4175/#/');
    const data = page.getByRole('button',{name:'数据管理',exact:true});
    const settings = page.getByRole('button',{name:'设置',exact:true});
    await expect(data).toBeVisible();
    await expect(page.getByRole('button',{name:'强制刷新',exact:true})).toHaveCount(0);
    await data.click();
    // 数据管理菜单项使用 role=menuitem。
    await expect(page.getByRole('menuitem',{name:'导出数据',exact:true})).toBeVisible();
    await expect(page.getByRole('menuitem',{name:'云端备份',exact:true})).toBeDisabled();
    await settings.click();
    await expect(page.getByRole('menuitem',{name:'导出数据',exact:true})).toHaveCount(0);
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
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');
    const root = page.locator('#root');
    await expect(page.locator('[data-home-grid]')).toBeVisible();
    const applyInsets = async (top,right,bottom,left) => page.evaluate(([t,r,b,l]) => {
        for (const [side,value] of Object.entries({top:t,right:r,bottom:b,left:l})) {
            document.documentElement.style.setProperty('--qbank-safe-'+side,value+'px');
        }
    }, [top,right,bottom,left]);
    await applyInsets(59,0,34,0);
    await expect.poll(async()=>Math.round((await root.boundingBox()).y)).toBe(59);
    await expect.poll(async()=>Math.round((await root.boundingBox()).height)).toBe(751);
    await expect(page.getByTestId('home-square-panel')).toBeVisible();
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

test('首页题库广场入口可打开完整广场和私有题库管理', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');
    await page.getByRole('button',{name:'题库广场',exact:true}).click();
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    await expect(page.getByRole('heading',{name:'私有题库',exact:true})).toBeVisible();
    expect(new URL(page.url()).hash).toContain('view=bank-square');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('扩展投稿入口仍展示公开投稿与私有题库，手机端上下排列', async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://127.0.0.1:4175/#/');
 const layout=page.getByRole('region',{name:'题库分享与管理'});
 await expect(layout).toHaveCount(0);
 await page.goto('http://127.0.0.1:4175/#/?view=bank-square');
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

test('首页与题库广场通过共享容器双向 Morph 过渡', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await mockSignedInApi(page);
    // 用可观测的 View Transition 替身验证旧、新快照中的共享元素配对。
    await page.addInitScript(() => {
        const collect = () => Array.from(document.querySelectorAll('*'))
            .map(element => ({
                name: element.style.viewTransitionName || getComputedStyle(element).viewTransitionName,
                tagName: element.tagName,
                isTrigger: element.hasAttribute('data-bank-square-trigger'),
            }))
            .filter(element => element.name === 'card-bank-square');
        window.__qbankViewTransitions = [];
        Object.defineProperty(document, 'startViewTransition', {
            configurable: true,
            value: callback => {
                const record = {old: collect(), next: []};
                window.__qbankViewTransitions.push(record);
                let finished;
                try {
                    const result = callback();
                    finished = Promise.resolve(result).then(() => { record.next = collect(); });
                } catch (error) {
                    finished = Promise.reject(error);
                }
                return {finished, ready: Promise.resolve(), updateCallbackDone: finished};
            },
        });
    });

    await page.goto('http://127.0.0.1:4175/#/');
    const trigger = page.getByRole('button', {name: '题库广场', exact: true});
    await expect(trigger).toBeVisible();
    await trigger.click();
    await expect(page.getByRole('heading', {name: '题库广场', exact: true})).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__qbankViewTransitions.length)).toBe(1);

    const opening = await page.evaluate(() => window.__qbankViewTransitions[0]);
    expect(opening.old.some(item => item.tagName === 'BUTTON' && item.isTrigger)).toBeTruthy();
    expect(opening.next.some(item => item.tagName === 'MAIN')).toBeTruthy();

    await page.getByRole('button', {name: '返回首页', exact: true}).click();
    await expect(trigger).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__qbankViewTransitions.length)).toBe(2);

    const closing = await page.evaluate(() => window.__qbankViewTransitions[1]);
    expect(closing.old.some(item => item.tagName === 'MAIN')).toBeTruthy();
    expect(closing.next.some(item => item.tagName === 'BUTTON' && item.isTrigger)).toBeTruthy();
});
