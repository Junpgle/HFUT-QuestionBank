import {test, expect} from '@playwright/test';

const seedHomeCards = async (page,count=24) => {
    await page.addInitScript(n=>{
        localStorage.setItem('custom_subjects_list',JSON.stringify(Array.from({length:n},(_,i)=>({
            id:'custom-ci-home-'+i,name:'测试题库 '+(i+1),shortName:'测试题库 '+(i+1),icon:'📚',category:'自建题库',isCustom:true,lectures:[{id:1,name:'第一章'}]
        }))));
    },count);
};

const mockSignedInApi = async (page, {cloudSync = true} = {}) => {
    // 预先标记考前提醒为已读，避免弹窗遮挡后续操作。
    await page.addInitScript(()=>{localStorage.setItem('auth_token','test-token');localStorage.setItem('user_info',JSON.stringify({id:1,username:'测试同学'}));localStorage.setItem('qbank_exam_reminder_dismissed','1');});
    await page.route('https://worker.junpgle.me/api/**',async route=>{
        const req=route.request(),path=new URL(req.url()).pathname;
        const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
        if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
        if(path==='/api/SystemConfig')return route.fulfill({json:{success:true,value:'0.0.0'},headers});
        const privacy={version:'2026-12-07-v4',accepted:true,accountAccepted:true,mode:cloudSync?'cloud':null,cloudSync,shareStats:cloudSync,state:'accepted'};
        await route.fulfill({json:{success:true,...privacy,privacy},headers});
    });
};

test('首页小号快捷按钮滚出视口后才显示完整悬浮顶栏', async ({page}) => {
    await seedHomeCards(page);
    await page.setViewportSize({width:1440,height:900});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');

    const navBar=page.locator('[data-app-nav]');
    const buttonGroup=page.locator('[data-home-nav-buttons]');
    const buttons=buttonGroup.locator('[data-home-nav-pages]').getByRole('link');
    const primary=page.locator('.app-nav-primary');
    const tools=page.locator('.app-nav-tools');

    await expect(buttonGroup).toBeVisible();
    await expect(buttons).toHaveCount(3);
    await expect(buttons).toHaveText(['题库','数据','账号']);
    await expect(buttonGroup.getByRole('link',{name:'题库'})).toHaveAttribute('href','#/square');
    await expect(navBar).toBeHidden();
    const homeActions=page.locator('[data-home-nav-actions]');
    await expect(homeActions).toBeVisible();
    await expect(homeActions.getByRole('button',{name:'数据管理'})).toBeVisible();
    await expect(homeActions.locator('button[title^="主题："]')).toBeVisible();
    await expect(homeActions.locator('[data-fullscreen-control="inline"]')).toBeVisible();
    await expect(homeActions.getByRole('button',{name:'问题与建议反馈'})).toBeVisible();
    await expect(homeActions.getByRole('button',{name:'设置'})).toBeVisible();

    const initial=await page.evaluate(()=>{
        const group=document.querySelector('[data-home-nav-buttons]');
        const nav=group.querySelector('[data-home-nav-pages]');
        const motto=document.querySelector('[data-home-motto]');
        const mottoRect=motto.getBoundingClientRect();
        const groupRect=group.getBoundingClientRect();
        const navRect=nav.getBoundingClientRect();
        const actionsRect=group.querySelector('[data-home-nav-actions]').getBoundingClientRect();
        const style=getComputedStyle(group);
        const buttonRects=[...nav.querySelectorAll('a')].map(el=>el.getBoundingClientRect());
        return {
            mottoBottom:mottoRect.bottom,
            groupInsideHero:Boolean(group.closest('[data-home-hero]')),
            groupTop:groupRect.top,
            groupBottom:groupRect.bottom,
            navLeft:navRect.left,
            navTop:navRect.top,
            navRight:navRect.right,
            navBottom:navRect.bottom,
            actionsLeft:actionsRect.left,
            actionsTop:actionsRect.top,
            actionsRight:actionsRect.right,
            groupLeft:groupRect.left+parseFloat(style.paddingLeft),
            groupRight:groupRect.right-parseFloat(style.paddingRight),
            buttonHeights:buttonRects.map(rect=>rect.height),
            navWidth:navRect.width,
        };
    });
    expect(initial.groupInsideHero).toBeTruthy();
    expect(initial.groupTop).toBeGreaterThanOrEqual(initial.mottoBottom);
    expect(initial.groupTop-initial.mottoBottom).toBeLessThanOrEqual(20);
    expect(initial.groupBottom).toBeGreaterThan(0);
    expect(Math.abs(initial.navLeft-initial.groupLeft)).toBeLessThanOrEqual(1);
    expect(initial.navRight).toBeLessThan(initial.groupRight);
    // 宽屏下页面入口与工具按钮同在一行。
    expect(Math.abs(initial.actionsTop-initial.navTop)).toBeLessThanOrEqual(4);
    expect(initial.actionsLeft).toBeGreaterThan(initial.navRight);
    expect(initial.actionsRight-initial.groupLeft).toBeLessThan(680);
    expect(initial.navWidth).toBeLessThan(360);
    expect(initial.buttonHeights.every(height=>height<=40)).toBeTruthy();

    // 独立小按钮组完全滚出顶部后，才显示原有完整悬浮导航。
    await page.evaluate(()=>{
        const root=document.getElementById('root');
        const rect=document.querySelector('[data-home-nav-buttons]').getBoundingClientRect();
        root.scrollTo({top:root.scrollTop+rect.bottom+4,behavior:'auto'});
    });
    await expect(navBar).toHaveAttribute('data-scrolled','true');
    await expect(navBar).toBeVisible();
    await expect(primary).toBeVisible();
    await expect(tools).toBeVisible();
    await expect(tools.getByRole('button',{name:'数据管理'})).toBeVisible();
    await expect(tools.locator('button[title^="主题："]')).toBeVisible();
    await expect(tools.locator('[data-fullscreen-control="inline"]')).toBeVisible();
    await expect(tools.getByRole('button',{name:'问题与建议反馈'})).toBeVisible();
    await expect(tools.getByRole('button',{name:'设置'})).toBeVisible();
    const navGeometry=await navBar.locator('.app-nav-block').evaluateAll(nodes=>nodes.map(el=>({height:el.getBoundingClientRect().height,radius:getComputedStyle(el).borderTopLeftRadius,padding:getComputedStyle(el).paddingTop})));
    expect(navGeometry).toEqual(Array(2).fill({height:52,radius:'26px',padding:'3px'}));
    expect(await navBar.evaluate(el=>el.getBoundingClientRect().top)).toBeLessThanOrEqual(2);

    // 回到顶部，完整悬浮导航隐藏，页面内小按钮恢复显示。
    await page.evaluate(()=>document.getElementById('root').scrollTo({top:0,behavior:'auto'}));
    await expect(navBar).toBeHidden();
    await expect(buttonGroup).toBeVisible();

    // 手机端全屏收纳进设置，外露按钮靠左排列且不产生横向溢出。
    await page.setViewportSize({width:390,height:844});
    await expect(buttons).toHaveCount(3);
    await expect(homeActions.getByRole('button',{name:'数据管理'})).toBeVisible();
    await expect(homeActions.locator('[data-fullscreen-control="inline"]')).toHaveCount(0);
    const mobileSettings=homeActions.getByRole('button',{name:'设置'});
    await expect(mobileSettings).toBeVisible();
    await mobileSettings.click();
    await expect(homeActions.getByRole('menuitem',{name:'全屏',exact:true})).toBeVisible();
    await expect(homeActions.getByRole('menuitem',{name:'问题与建议反馈'})).toBeVisible();
    await expect(homeActions.getByRole('menuitem',{name:'GitHub 开源仓库'})).toBeVisible();
    await mobileSettings.click();
    await expect(homeActions.locator('button[title^="主题："]')).toHaveCount(0);
    await expect(homeActions.getByRole('button',{name:'问题与建议反馈'})).toHaveCount(0);
    await expect(homeActions.getByRole('link',{name:'GitHub 开源仓库'})).toHaveCount(0);
    const mobile=await page.evaluate(()=>{
        const group=document.querySelector('[data-home-nav-buttons]');
        const nav=group.querySelector('[data-home-nav-pages]');
        const actions=group.querySelector('[data-home-nav-actions]');
        const navRect=nav.getBoundingClientRect();
        const actionsRect=actions.getBoundingClientRect();
        const rects=[...nav.querySelectorAll('a')].map(el=>el.getBoundingClientRect());
        return {
            navTop:navRect.top,
            navRight:navRect.right,
            actionsTop:actionsRect.top,
            actionsLeft:actionsRect.left,
            actionsRight:actionsRect.right,
            buttonLeft:rects[0].left,
            buttonRight:rects.at(-1).right,
            scrollWidth:document.documentElement.scrollWidth,
            innerWidth,
            widths:rects.map(rect=>rect.width),
            heights:rects.map(rect=>rect.height),
        };
    });
    expect(mobile.buttonLeft).toBeGreaterThanOrEqual(0);
    expect(Math.abs(mobile.actionsTop-mobile.navTop)).toBeLessThanOrEqual(4);
    expect(mobile.actionsLeft).toBeGreaterThanOrEqual(mobile.navRight);
    expect(mobile.actionsRight).toBeLessThanOrEqual(mobile.innerWidth);
    expect(mobile.buttonRight).toBeLessThanOrEqual(mobile.innerWidth);
    expect(mobile.scrollWidth).toBeLessThanOrEqual(mobile.innerWidth);
    expect(mobile.widths.every(width=>width<130)).toBeTruthy();
    expect(mobile.heights.every(height=>height<=40)).toBeTruthy();
    await expect(navBar).toBeHidden();
});

test('首页导航菜单展开时始终覆盖下方题库卡片', async ({page}) => {
    await seedHomeCards(page,4);
    await page.setViewportSize({width:390,height:844});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');

    const settings=page.locator('[data-home-nav-actions]').getByRole('button',{name:'设置'});
    await settings.click();
    const menu=page.locator('[data-home-nav-actions]').getByRole('menu',{name:'设置'});
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem',{name:'API 设置'})).toBeVisible();

    await expect(page.locator('[data-home-grid] > [role="button"]').first()).toBeVisible();
    const stacking=await page.evaluate(()=>{
        const hero=document.querySelector('[data-home-hero]');
        const left=hero.querySelector('.app-rise > div');
        const menu=document.querySelector('[data-home-nav-actions] [role="menu"][aria-label="设置"]');
        const card=document.querySelector('[data-home-grid] > [role="button"]');
        const menuRect=menu.getBoundingClientRect();
        const cardRect=card.getBoundingClientRect();
        const leftEdge=Math.max(menuRect.left,cardRect.left);
        const rightEdge=Math.min(menuRect.right,cardRect.right);
        const topEdge=Math.max(menuRect.top,cardRect.top);
        const bottomEdge=Math.min(menuRect.bottom,cardRect.bottom);
        const overlaps=rightEdge>leftEdge&&bottomEdge>topEdge;
        const x=overlaps?(leftEdge+rightEdge)/2:(menuRect.left+menuRect.right)/2;
        const y=overlaps?(topEdge+bottomEdge)/2:(menuRect.top+menuRect.bottom)/2;
        return {
            leftZIndex:getComputedStyle(left).zIndex,
            overlaps,
            menuOwnsPoint:menu.contains(document.elementFromPoint(x,y)),
        };
    });
    expect(stacking.leftZIndex).toBe('50');
    expect(stacking.menuOwnsPoint).toBeTruthy();
});

test('题库广场支持搜索筛选与添加到首页，添加结果在首页持久保留', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');
    const homeCards=page.locator('[data-home-grid] > [role="button"]');
    await expect(page.locator('[data-home-hero]')).toBeVisible();
    await expect(homeCards).toHaveCount(0);
    const initialCount=await homeCards.count();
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
    // 题库广场中点击筛选结果可能滚动页面，移动端顶栏会按设计自动隐藏。
    // 本用例验证添加结果的持久化，返回首页前先回到顶部恢复全局导航。
    await page.locator('#root').evaluate(el => el.scrollTo({top:0,behavior:'instant'}));
    const homeLink = page.locator('[data-app-nav]').getByRole('link',{name:'首页',exact:true});
    await expect(page.locator('[data-app-nav]')).not.toHaveAttribute('data-scroll-hidden','true');
    await expect(homeLink).toBeVisible();
    await homeLink.click();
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
    // 首页锚点处会投影快捷操作；全局导航里也有同名按钮，所以测试需限定首页区域。
    const home = page.locator('#root');
    const data = home.getByRole('button',{name:'数据管理',exact:true});
    const settings = home.getByRole('button',{name:'设置',exact:true});
    await expect(data).toBeVisible();
    await expect(home.getByRole('menuitem',{name:'强制升级',exact:true})).toHaveCount(0);
    await data.click();
    // 数据管理菜单项使用 role=menuitem。
    const dataMenu = home.getByRole('menu',{name:'数据管理',exact:true});
    await expect(dataMenu).toBeVisible();
    await expect(home.getByRole('menuitem',{name:'导出数据',exact:true})).toBeVisible();
    await expect(home.getByRole('menuitem',{name:'云端备份',exact:true})).toBeDisabled();
    const dataBox = await dataMenu.boundingBox();
    expect(dataBox).not.toBeNull();
    expect(dataBox.x).toBeGreaterThanOrEqual(0);
    expect(dataBox.x + dataBox.width).toBeLessThanOrEqual(390);
    await settings.click();
    await expect(home.getByRole('menuitem',{name:'导出数据',exact:true})).toHaveCount(0);
    const settingsMenu = home.locator('#nav-settings-menu');
    await expect(settingsMenu).toBeVisible();
    await expect(home.getByRole('menuitem',{name:'强制升级',exact:true})).toBeVisible();
    const settingsBox = await settingsMenu.boundingBox();
    expect(settingsBox).not.toBeNull();
    expect(settingsBox.x).toBeGreaterThanOrEqual(0);
    expect(settingsBox.x + settingsBox.width).toBeLessThanOrEqual(390);
    await page.keyboard.press('Escape');
    await expect(settings).toHaveAttribute('aria-expanded','false');
    await expect(page.getByRole('menuitem',{name:'强制升级',exact:true})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();

    await page.setViewportSize({width:1280,height:800});
    await data.click();
    await expect(dataMenu).toBeVisible();
    const desktopDataBox = await dataMenu.boundingBox();
    expect(desktopDataBox).not.toBeNull();
    expect(desktopDataBox.x).toBeGreaterThanOrEqual(0);
    expect(desktopDataBox.x + desktopDataBox.width).toBeLessThanOrEqual(1280);
    const themeTrigger = page.locator('[data-home-nav-actions] button[title^="主题："]');
    await themeTrigger.click();
    const themeMenu = page.getByRole('menu',{name:'主题',exact:true});
    await expect(themeMenu).toBeVisible();
    const themeBox = await themeMenu.boundingBox();
    expect(themeBox).not.toBeNull();
    expect(themeBox.x).toBeGreaterThanOrEqual(0);
    expect(themeBox.x + themeBox.width).toBeLessThanOrEqual(1280);
    await page.keyboard.press('Escape');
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
    await expect(page.locator('[data-home-hero]')).toBeVisible();
    const applyInsets = async (top,right,bottom,left) => page.evaluate(([t,r,b,l]) => {
        for (const [side,value] of Object.entries({top:t,right:r,bottom:b,left:l})) {
            document.documentElement.style.setProperty('--qbank-safe-'+side,value+'px');
        }
    }, [top,right,bottom,left]);
    await applyInsets(59,0,34,0);
    await expect.poll(async()=>Math.round((await root.boundingBox()).y)).toBe(59);
    await expect.poll(async()=>Math.round((await root.boundingBox()).height)).toBe(751);
    await expect(page.locator('[data-home-hero]')).toBeVisible();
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
  const privacy={version:'2026-12-07-v4',accepted:true,accountAccepted:true,mode:'cloud',cloudSync:true,shareStats:true,state:'accepted'};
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
    expect(new URL(page.url()).hash).toContain('/square');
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

    await page.locator('[data-app-nav]').getByRole('link',{name:'首页',exact:true}).click();
    await expect(trigger).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__qbankViewTransitions.length)).toBe(2);

    const closing = await page.evaluate(() => window.__qbankViewTransitions[1]);
    expect(closing.old.some(item => item.tagName === 'MAIN')).toBeTruthy();
    expect(closing.next.some(item => item.tagName === 'BUTTON' && item.isTrigger)).toBeTruthy();
});


test('首页自定义题库投稿入口跳转题库广场，分享管理区不嵌入首页', async ({page}) => {
    await page.setViewportSize({width:1440,height:900});
    await page.addInitScript(() => {
        localStorage.setItem('custom_subjects_list', JSON.stringify([{
            id:'custom-share-entry-test',
            name:'本地测试题库',
            shortName:'本地测试题库',
            icon:'📚',
            category:'自建题库',
            isCustom:true,
            lectures:[{id:1,name:'第一章'}],
        }]));
    });
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');

    const layout = page.getByRole('region',{name:'题库分享与管理'});
    await expect(layout).toHaveCount(0);
    const contribution = page.getByRole('button',{name:'贡献题库：本地测试题库',exact:true});
    await expect(contribution).toBeVisible();

    await contribution.click();
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    await expect(layout).toBeVisible();
    await expect(page.getByRole('dialog',{name:'贡献题库'})).toBeVisible();
    expect(new URL(page.url()).hash).toContain('/square');

    await page.getByRole('dialog',{name:'贡献题库'}).getByRole('button',{name:'关闭贡献题库'}).click();
    await expect(page.getByRole('dialog',{name:'贡献题库'})).toBeHidden();
    await page.locator('[data-app-nav]').getByRole('link',{name:'首页',exact:true}).click();
    await expect(layout).toHaveCount(0);
});

test('全局导航在普通路由间保留同一 DOM 节点，品牌进入介绍，关于入口保留，旧广场链接兼容', async ({page}) => {
    await page.setViewportSize({width:1440,height:900});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/report');
    await expect(page.getByRole('heading',{name:'学习数据报表'})).toBeVisible();
    const nav=page.locator('[data-app-nav]');
    await expect(nav).toBeVisible();
    await nav.evaluate(el => { el.dataset.mountProbe='same-node'; });
    await expect(nav.getByRole('navigation',{name:'主导航'}).getByRole('link')).toHaveText(['首页','题库','数据','账号']);
    await nav.getByRole('link',{name:'题库',exact:true}).click();
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    await expect(nav).toHaveAttribute('data-mount-probe','same-node');
    await expect(nav.getByRole('link',{name:'题库',exact:true})).toHaveAttribute('aria-current','page');
    await nav.getByRole('link',{name:'账号',exact:true}).click();
    await expect(page).toHaveURL(/#\/account/);
    await expect(nav).toHaveAttribute('data-mount-probe','same-node');
    await nav.getByRole('link',{name:'Qbank 产品介绍',exact:true}).click();
    await expect(page).toHaveURL(/#\/introduce$/);
    await expect(page.getByRole('heading',{name:/复习有计划/})).toBeVisible();
    await expect(page.getByRole('heading',{name:'探索全部功能'})).toBeAttached();
    await expect(nav).toHaveAttribute('data-mount-probe','same-node');
    await page.getByRole('navigation',{name:'页脚链接'}).getByRole('link',{name:'关于 Qbank',exact:true}).click();
    await expect(page).toHaveURL(/#\/about$/);
    await expect(nav).toHaveAttribute('data-mount-probe','same-node');
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(0);
    await nav.getByRole('link',{name:'首页',exact:true}).click();
    await expect(page.locator('[data-home-hero]')).toBeVisible();
    await expect(nav).toHaveAttribute('data-mount-probe','same-node');
    await page.locator('[data-home-hero]').getByRole('link',{name:'Qbank 产品介绍',exact:true}).click();
    await expect(page).toHaveURL(/#\/introduce$/);
    await expect(nav).toHaveAttribute('data-mount-probe','same-node');
    await page.goto('http://127.0.0.1:4175/#/?view=bank-square');
    await expect(page).toHaveURL(/#\/square$/);
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    await expect(page.locator('[data-app-nav]')).toHaveCount(1);
});

test('无记录的新游客冷启动进入介绍页，站内仍可返回学习首页', async ({page}) => {
    await page.goto('http://127.0.0.1:4175/#/');
    await expect(page).toHaveURL(/#\/introduce$/);
    await expect(page.getByRole('heading',{name:/复习有计划/})).toBeVisible();
    await page.locator('[data-app-nav]').getByRole('link',{name:'首页',exact:true}).click();
    await expect(page.locator('[data-home-hero]')).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
});
test('未登录但已有本地题库的游客冷启动保留首页', async ({page}) => {
    await seedHomeCards(page);
    await page.goto('http://127.0.0.1:4175/#/');
    await expect(page.locator('[data-home-hero]')).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
});

test('切换一级页面保留学习容器和广场筛选，不重复加载本地学习记录', async ({page}) => {
    await page.setViewportSize({width:1440,height:900});
    await mockSignedInApi(page);
    await page.addInitScript(()=>{
        window.__studySnapshotReads=0;
        const get=IDBObjectStore.prototype.get;
        IDBObjectStore.prototype.get=function(key){
            if(key==='app_correctStreaks')window.__studySnapshotReads++;
            return get.call(this,key);
        };
    });
    let catalogRequests=0;
    page.on('request',request=>{
        if(new URL(request.url()).pathname==='/api/private-banks/catalog'&&request.method()==='GET')catalogRequests++;
    });
    await page.goto('http://127.0.0.1:4175/#/');
    const home=page.locator('[data-home-hero]');
    await expect(home).toBeVisible();
    const reads=await page.evaluate(()=>window.__studySnapshotReads);
    expect(reads).toBeGreaterThan(0);
    const catalogResponse=page.waitForResponse(response=>new URL(response.url()).pathname==='/api/private-banks/catalog'&&response.request().method()==='GET');
    await page.getByRole('button',{name:'题库广场',exact:true}).click();
    await catalogResponse;
    const query=page.getByRole('textbox',{name:'搜索题库'});
    await expect(query).toBeVisible();
    await expect.poll(()=>catalogRequests).toBeGreaterThan(0);
    const initialCatalogRequests=catalogRequests;
    await query.fill('计算机');
    const nav=page.locator('[data-app-nav]');
    await nav.getByRole('link',{name:'数据',exact:true}).click();
    await expect(page.getByRole('heading',{name:'学习数据报表'})).toBeVisible();
    await nav.getByRole('link',{name:'账号',exact:true}).click();
    await expect(page.getByRole('heading',{name:'账号与数据'})).toBeVisible();
    await nav.getByRole('link',{name:'首页',exact:true}).click();
    await expect(home).toBeVisible();
    expect(await page.evaluate(()=>window.__studySnapshotReads)).toBe(reads);
    await page.getByRole('button',{name:'题库广场',exact:true}).click();
    await expect(query).toHaveValue('计算机');
    expect(catalogRequests).toBe(initialCatalogRequests);
    await nav.getByRole('link',{name:'数据',exact:true}).click();
    await expect(page.getByRole('heading',{name:'学习数据报表'})).toBeVisible();
    await expect(page.getByText('正在同步数据...', {exact:true})).toHaveCount(0);
});


test('移动端全局顶栏随滚动方向隐藏与恢复，菜单打开时保持显示，桌面端不变', async ({page}) => {
    await seedHomeCards(page,4);
    await page.setViewportSize({width:390,height:844});
    await mockSignedInApi(page);
    await page.goto('http://127.0.0.1:4175/#/');
    await page.evaluate(()=>{
        const spacer=document.createElement('div');
        spacer.style.height='1600px';
        spacer.dataset.navScrollTestSpacer='true';
        document.getElementById('root').appendChild(spacer);
    });

    const nav=page.locator('[data-app-nav]');
    const anchor=page.locator('[data-home-nav-buttons]');
    await expect(anchor).toBeVisible();
    await page.evaluate(()=>{
        const root=document.getElementById('root');
        const rect=document.querySelector('[data-home-nav-buttons]').getBoundingClientRect();
        root.scrollTo({top:root.scrollTop+rect.bottom+160,behavior:'auto'});
    });
    await expect(nav).toHaveAttribute('data-anchor-visible','true');
    await expect(nav).toHaveAttribute('data-scroll-hidden','true');
    await expect(nav.locator('.app-nav-block > :not(.app-nav-sync-slot)').first()).toHaveCSS('opacity','0');

    // 手指下滑（页面向上滚动）后，锚点仍在视口外，顶栏应重新出现。
    await page.evaluate(async ()=>{
        const root=document.getElementById('root');
        // 逐帧慢滑，不能依赖一次大幅滚动才能唤回导航。
        for (let i=0;i<10;i++) {
            root.scrollBy({top:-1,behavior:'instant'});
            await new Promise(resolve=>requestAnimationFrame(resolve));
        }
    });
    await expect(nav).not.toHaveAttribute('data-scroll-hidden','true');
    await expect(nav.locator('.app-nav-block > :not(.app-nav-sync-slot)').first()).toHaveCSS('opacity','1');

    const settings=nav.getByRole('button',{name:'设置',exact:true});
    await settings.click();
    await expect(nav.getByRole('menu',{name:'设置'})).toBeVisible();
    await page.evaluate(()=>{
        const root=document.getElementById('root');
        root.scrollTo({top:root.scrollTop+40,behavior:'auto'});
    });
    await expect(nav).not.toHaveAttribute('data-scroll-hidden','true');
    await settings.click();

    // 切换到桌面宽度后，继续滚动也不应设置移动端隐藏状态。
    await page.setViewportSize({width:1280,height:844});
    await page.evaluate(()=>{
        const root=document.getElementById('root');
        root.scrollTo({top:root.scrollTop+50,behavior:'auto'});
    });
    await expect(nav).not.toHaveAttribute('data-scroll-hidden','true');
});

test('停留首页不主动下载其他路由和学习工具',async({page})=>{
    await mockSignedInApi(page);
    const unused=[];
    page.on('request',request=>{
        const path=new URL(request.url()).pathname;
        if(/\/(Report|Introduce|AboutPage|AccountPrivacy|SmartLearning|QuestionBankBrowse|AIQuestionModal|CustomUploadModal|ReleaseNotes)\.jsx$/.test(path))unused.push(path);
    });
    await page.goto('http://127.0.0.1:4175/#/');
    await expect(page.locator('[data-home-hero]')).toBeVisible();
    await page.evaluate(()=>new Promise(resolve=>requestIdleCallback(()=>resolve(true),{timeout:2000})));
    expect(unused).toEqual([]);
});

test('更新提示长时间无人操作或重新聚焦时保留当前页面',async({page})=>{
    await page.clock.install();
    await seedHomeCards(page,2);
    await mockSignedInApi(page);
    await page.route('**/SystemConfig?key=app_version',route=>{
        if(route.request().method()==='OPTIONS')return route.fallback();
        return route.fulfill({json:{success:true,value:'99.0.0'},headers:{'Access-Control-Allow-Origin':'*'}});
    });
    await page.goto('http://127.0.0.1:4175/#/');
    const later=page.getByRole('button',{name:'暂不更新'});
    await expect(later).toBeVisible({timeout:15000});
    const origin=await page.evaluate(()=>performance.timeOrigin);
    await page.clock.fastForward('02:00:00');
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await expect(later).toBeVisible();
    await later.click();
    await expect(later).toBeHidden();
    expect(await page.evaluate(()=>performance.timeOrigin)).toBe(origin);
});
