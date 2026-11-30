import {test, expect} from '@playwright/test';

test('从首页下方进入广场时从顶部浏览，标签可筛选', async ({page}) => {
    await page.setViewportSize({width:390,height:640});
    await page.goto('http://127.0.0.1:4175/#/');
    const square = page.getByRole('button', {name:/题库广场/});
    await expect(square).toBeVisible();
    await square.scrollIntoViewIfNeeded();
    await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(0);
    await square.click();
    await expect(page.getByRole('heading',{name:'题库广场',exact:true})).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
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
