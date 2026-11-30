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
