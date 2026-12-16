import {test,expect} from '@playwright/test';
const url='http://127.0.0.1:4175/tests/smart-learning.html';
const t=new Date('2026-11-28T02:00:00Z');
const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function open(page){
  await page.clock.install({time:t});
  await page.goto(url);
  await expect(page.getByRole('heading',{name:'考试计划'})).toBeVisible();
}
async function plan(page){
  await page.getByLabel('考试日期').fill('2026-11-29');
  await button(page,'保存学习计划').click();
  await expect(button(page,'开始今日学习')).toBeVisible();
}
async function returnPlan(page){await button(page,'返回计划').click();await expect(page.getByRole('heading',{name:'考试计划'})).toBeVisible();}
async function openReport(page){const toggle=button(page,'记忆分析与热力图');if(await toggle.isVisible())await toggle.click();await expect(page.getByRole('heading',{name:'全题库记忆热力图'})).toBeVisible();}
test('review forecast stops on the exam day',async({page})=>{
  await open(page);await plan(page);
  const forecast=page.getByTestId('review-forecast');
  await expect(forecast.getByRole('heading',{name:'考前到期复习'})).toBeVisible();
  const days=forecast.locator('[data-review-forecast-day]');
  expect(await days.evaluateAll(nodes=>nodes.map(node=>node.dataset.reviewForecastDay))).toEqual(['2026-11-28','2026-11-29']);
  await expect(forecast).toContainText('截止 11-29');
});
async function selectCard(page,n){await openReport(page);await page.getByRole('button',{name:new RegExp('^第'+n+'题 ')}).click();await button(page,'立即强化').click();}
test('first exposure, mixed queue, multi-select and uncommitted draft survive reload',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await open(page);await plan(page);
  await button(page,'开始今日学习').click();
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'参考答案'})).toBeVisible();
  await expect(page.getByRole('progressbar',{name:'本题记忆阶段进度'})).toHaveAttribute('aria-valuenow','1');
  await button(page,'已记忆，继续').click();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await button(page,'已记忆，继续').click();
  await returnPlan(page);
  await selectCard(page,2);
  await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
  await page.getByRole('button',{name:/正确选项丙/}).click();
  await page.reload();
  await button(page,'继续上次学习').click();
  await expect(page.getByRole('button',{name:/正确选项丙/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/正确选项丁/}).click();
  await button(page,'确认提交').click();
  await expect(page.getByRole('status').filter({hasText:'回答正确'})).toBeVisible();
  await button(page,'记得').click();
  await returnPlan(page);
  await expect(page.getByText(/进入复习 0 题/)).toBeVisible();
  expect(await page.evaluate(()=>window.__learningAttempts.map(a=>({id:a.questionId,correct:a.isCorrect,objective:a.objective})))).toEqual([{id:'MG-2',correct:true,objective:true}]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  expect(errors).toEqual([]);
});
test('backup import merges on explicit confirmation and cross-day review hides answers',async({page})=>{
  await open(page);await plan(page);
  const mk=(id,kind,at,fields)=>({id:'00000000-0000-4000-8000-'+String(id).padStart(12,'0'),kind,at,day:'2026-11-27',...fields});
  const old=t.getTime()-86400000;
  const payload={format:'qbank-smart-learning-v1',subject:'maogai',exportedAt:t.getTime(),events:[mk(1,'intro',old,{questionId:'MG-1'}),mk(2,'rate',old+180000,{questionId:'MG-1',rating:3}),mk(3,'rate',old+240000,{questionId:'MG-1',rating:3}),mk(4,'rate',old+360000,{questionId:'MG-1',rating:3})]};
  await button(page,'学习记录备份 / 恢复').click();
  await page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
  await expect(page.getByText(/已验证 4 条事件/)).toBeVisible();
  await button(page,'确认合并').click();
  await expect(page.getByRole('status').filter({hasText:'备份已合并'}).filter({visible:true})).toBeVisible();
  await expect(page.getByText(/进入复习 1 题/)).toBeVisible();
  await button(page,'开始今日学习').click();
  // Queue starts with one new card, then alternates to old review.
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await button(page,'已记忆，继续').click();
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
  await page.getByRole('button',{name:/错误选项乙/}).click();
  await expect(page.getByText('需要重新巩固',{exact:true})).toBeVisible();
  await button(page,'重新学习').click();
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await expect(page.getByRole('progressbar',{name:'本题记忆阶段进度'})).toHaveAttribute('aria-valuetext','重新学习');
  await expect(page.getByRole('heading',{name:'参考答案'})).toBeVisible();
  expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
  await button(page,'已重新记忆，继续').click();
  await returnPlan(page);
  expect(await page.evaluate(()=>window.__learningAttempts.map(a=>({id:a.questionId,correct:a.isCorrect,objective:a.objective})))).toEqual([{id:'MG-1',correct:false,objective:true}]);
  if(await button(page,'学习记录备份 / 恢复').isVisible())await button(page,'学习记录备份 / 恢复').click();
  const download=page.waitForEvent('download');await button(page,'导出 JSON').click();
  expect((await download).suggestedFilename()).toMatch(/Qbank-智能学习-maogai/);
});
test('fill and short answer drafts, grading and self assessment',async({page})=>{
  await open(page);await plan(page);
  for(const n of [3,4]){
    await openReport(page);
    await page.getByRole('button',{name:new RegExp('^第'+n+'题 ')}).click();
    await button(page,'学习此题').click();
    await button(page,'已记忆，继续').click();
    await returnPlan(page);
  }
  await selectCard(page,3);
  await page.getByLabel('填空 1').fill('答案庚');
  await button(page,'确认提交').click();
  await expect(page.getByRole('status').filter({hasText:'回答正确'})).toBeVisible();
  await button(page,'记得').click();
  await returnPlan(page);
  await selectCard(page,4);
  await page.getByRole('textbox',{name:/先独立回忆/}).fill('我记得的要点');
  await button(page,'展示参考答案').click();
  await expect(page.getByText('参考要点辛',{exact:true})).toBeVisible();
  await button(page,'模糊').click();
  await returnPlan(page);
  await expect(page.getByText(/进入复习 0 题/)).toBeVisible();
});

test('quick introductions return to first recall before all new cards are shown',async({page})=>{
  await open(page);await plan(page);
  await button(page,'开始今日学习').click();
  for(const name of ['测试单选：首题','测试多选：第二题']){
    await expect(page.getByRole('heading',{name})).toBeVisible();
    await button(page,'已记忆，继续').click();
  }
  await expect(page.getByRole('heading',{name:/测试填空/})).toBeVisible();
  await button(page,'已记忆，继续').click();
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
  await expect(page.getByRole('progressbar',{name:'本题记忆阶段进度'})).toHaveAttribute('aria-valuenow','2');
});

test('memory stage is compact and not duplicated on mobile or desktop',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await open(page);await plan(page);
  await button(page,'开始今日学习').click();
  for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
    await page.setViewportSize(viewport);
    const progress=page.getByRole('progressbar',{name:'本题记忆阶段进度'});
    await expect(progress).toHaveCount(1);
    const rect=await progress.evaluate(el=>el.parentElement.getBoundingClientRect().height);
    expect(rect).toBeLessThanOrEqual(28);
    await expect(page.getByText('当前阶段：学习新题',{exact:true})).toHaveCount(0);
  }
});

test('desktop daily question grid highlights current question and revisits history without changing the active task',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await open(page);await plan(page);
 await button(page,'开始今日学习').click();
 const grid=page.getByRole('region',{name:'今日学习题号'});
 await expect(grid).toBeVisible();
 await expect(grid.getByRole('button',{name:/第 \d+ 题/})).toHaveCount(5);
 await expect(grid.getByRole('button',{name:/第 1 题 · 当前查看/})).toHaveAttribute('aria-current','true');
 await expect(grid.getByRole('button',{name:/第 2 题 · 未学习/})).toBeDisabled();
 await button(page,'已记忆，继续').click();
 await expect(grid.getByRole('button',{name:/第 2 题 · 当前查看/})).toHaveAttribute('aria-current','true');
 await grid.getByRole('button',{name:/第 1 题 · 待巩固/}).click();
 const inspected=grid.getByRole('button',{name:/第 1 题 · 当前查看 · 待巩固/});
 await expect(inspected).toHaveAttribute('data-learning-status','pending');
 await expect(inspected).toHaveAttribute('data-strength','0');
 await expect(inspected.getByTestId('learning-strength-fill')).toHaveCSS('height','0px');
 const indicator=grid.locator('[data-qbank-question-indicator]');
 await expect(indicator).toBeVisible();
 await expect.poll(()=>inspected.evaluate(el=>{
   const frame=el.parentElement.querySelector('[data-qbank-question-indicator]');
   const a=el.getBoundingClientRect(),b=frame.getBoundingClientRect();
   return Math.max(Math.abs(a.left-b.left),Math.abs(a.top-b.top),Math.abs(a.width-b.width),Math.abs(a.height-b.height));
 })).toBeLessThan(1);
 await expect(inspected).toHaveClass(/border-blue-200/);
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await grid.getByRole('button',{name:/第 2 题 · 未学习/}).click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
});

test('learned grid opens persisted questions after reload and keeps active task unchanged',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await open(page);await plan(page);
 await button(page,'开始今日学习').click();
 await button(page,'已记忆，继续').click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 await page.reload();
 await button(page,'继续上次学习').click();
 const grid=page.getByRole('region',{name:'今日学习题号'});
 await expect(grid.getByRole('button',{name:/第 1 题 · 待巩固/})).toBeEnabled();
 await grid.getByRole('button',{name:/第 1 题 · 待巩固/}).click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'参考答案'})).toBeVisible();
 await expect(page.getByText('需要重新巩固',{exact:true})).toHaveCount(0);
 await button(page,'回到当前学习').click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
});

test('daily grid scrolls independently and smoothly centers a newly selected question',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install({time:t});
  await page.goto(url+'?large=1');
  await expect(page.getByRole('heading',{name:'考试计划'})).toBeVisible();
  await plan(page);
  await openReport(page);
  await page.getByRole('button',{name:/^第51题 /}).click();
  await button(page,'学习此题').click();
  const scroller=page.getByTestId('learning-question-scroll');
  const progress=page.getByTestId('learning-daily-progress');
  await expect(scroller).toBeVisible();
  const selected=scroller.locator('[aria-current=true]');
  await expect(selected).toHaveText('51');
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await expect.poll(()=>scroller.evaluate(el=>{
    const r=el.getBoundingClientRect(),b=el.querySelector('[aria-current=true]').getBoundingClientRect();
    return Math.abs((r.top+r.bottom-b.top-b.bottom)/2);
  })).toBeLessThan(3);
  const before=await progress.boundingBox();
  await scroller.evaluate(el=>el.scrollTop=0);
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBe(0);
  expect(await progress.boundingBox()).toEqual(before);
  await page.clock.runFor(6000);
  expect(await scroller.evaluate(el=>el.scrollTop)).toBe(0);
});

test('waiting for first recall offers explicit early reinforcement or more new cards',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await open(page);
 await page.getByLabel('考试日期').fill('2026-12-15');
 await button(page,'保存学习计划').click();
 await button(page,'开始今日学习').click();
 await button(page,'已记忆，继续').click();
 await expect(page.getByRole('heading',{name:'继续巩固'})).toBeVisible();
 await expect(button(page,'加学新题')).toBeVisible();
 await button(page,'立即巩固').click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
 expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
});

test('extra new-card study opens the remaining queue without changing the exam plan',async({page})=>{
  await page.setViewportSize({width:1280,height:800});await open(page);
  await page.getByLabel('考试日期').fill('2026-12-15');
  await button(page,'保存学习计划').click();
  await expect(page.getByRole('button',{name:/无限突击/})).toBeDisabled();
  await button(page,'开始今日学习').click();
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await button(page,'已记忆，继续').click();
  await button(page,'加学新题').click();
  await expect(page.getByTestId('learning-daily-progress')).toContainText('1 / 5');
  await expect(page.getByTestId('learning-daily-progress')).toContainText('加学新题');
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await button(page,'返回计划').click();
  await expect(page.getByText('2026-12-15')).toBeVisible();
});

test('extra new-card mode survives reload while a question draft is pending',async({page})=>{
  await page.setViewportSize({width:1280,height:800});await open(page);
  await page.getByLabel('考试日期').fill('2026-12-15');
  await button(page,'保存学习计划').click();
  await button(page,'开始今日学习').click();
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await button(page,'已记忆，继续').click();
  await button(page,'加学新题').click();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await page.reload();
  await button(page,'继续上次学习').click();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await button(page,'已记忆，继续').click();
  await expect(page.getByRole('heading',{name:'测试填空：第三题'})).toBeVisible();
  await expect(page.getByTestId('learning-daily-progress')).toContainText('2 / 5');
  await page.clock.setSystemTime(new Date(t.getTime()+86400000));
  await page.reload();
  await button(page,'继续上次学习').click();
  await expect(page.getByRole('heading',{name:'测试填空：第三题'})).toBeVisible();
  await expect(page.getByTestId('learning-daily-progress')).not.toContainText('加学新题');
});


test('public infinite cram reuses the desktop study UI, exclusions and repeat flow without a personal plan',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-12-04T02:00:00Z')});
  await page.goto(url);
  await expect(page.getByRole('heading',{name:'考试计划'})).toBeVisible();
  for(const type of ['多选题','填空题','简答题','判断题'])await page.getByLabel('跳过'+type).check();
  await page.getByRole('button',{name:/^无限突击/}).click();
  const session=page.locator('[data-wide-study="learning"]');
  const grid=session.getByRole('region',{name:'突击题号'});
  const progress=session.getByTestId('learning-cram-progress');
  await expect(session.locator('[data-wide-study-sidebar]')).toBeVisible();
  await expect(session.locator('[data-wide-study-actions]')).toBeVisible();
  await expect(grid.getByRole('button')).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
  await page.getByRole('button',{name:/错误选项乙/}).click();
  await button(page,'重新学习').click();
  await button(page,'已重新记忆，继续').click();
  await expect(progress).toContainText('第 2 轮');
  await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
  await page.getByRole('button',{name:/正确选项甲/}).click();
  await button(page,'记得').click();
  await expect(progress).toContainText('第 3 轮');
  await expect(grid.locator('[aria-current=true]')).toHaveAttribute('data-strength','1');
  await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
  expect(await page.evaluate(()=>window.__learningAttempts.map(a=>[a.source,a.personalCorrect]))).toEqual([['exam-cram',false],['exam-cram',true]]);
  page.once('dialog',d=>d.accept());
  await button(page,'跳过此题').click();
  await expect(page.getByRole('heading',{name:'当前范围没有可突击题目'})).toBeVisible();
  await button(page,'返回计划').click();
  await expect(button(page,'手动跳过的题目（1）')).toBeVisible();
  await expect(button(page,'保存学习计划')).toBeVisible();
  await expect(page.getByRole('button',{name:/^无限突击/})).toBeDisabled();
  expect(errors).toEqual([]);
});

test('public infinite cram reuses mobile answer and rating controls',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.clock.install({time:new Date('2026-12-05T02:00:00Z')});
  await page.goto(url);
  await page.getByRole('button',{name:/^无限突击/}).click();
  await expect(page.locator('[data-wide-study="learning"]')).toBeVisible();
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
  await button(page,'忘记了，查看答案').click();
  await button(page,'重新学习').click();
  await button(page,'已重新记忆，继续').click();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
  await expect(button(page,'忘记了，查看答案')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('legacy one-success card is demoted and shows remaining reinforcement',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await open(page);await plan(page);
 const old=t.getTime()-86400000;
 const events=[{id:'00000000-0000-4000-8000-000000000011',kind:'intro',at:old,day:'2026-11-27',questionId:'MG-1'},
 {id:'00000000-0000-4000-8000-000000000012',kind:'rate',at:old+180000,day:'2026-11-27',questionId:'MG-1',rating:4}];
 await button(page,'学习记录备份 / 恢复').click();
 await page.locator('input[type=file]').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'qbank-smart-learning-v1',subject:'maogai',exportedAt:t.getTime(),events}))});
 await button(page,'确认合并').click();
 await expect(page.getByText(/进入复习 0 题/)).toBeVisible();
 await button(page,'开始今日学习').click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect(page.getByLabel('短时强化 1/3')).toBeVisible();
 const grid=page.getByRole('region',{name:'今日学习题号'});
 const first=grid.getByRole('button',{name:/第 1 题 · 当前查看 · 待巩固/});
 await expect(first).toHaveAttribute('data-strength','1');
 await expect(first.getByTestId('learning-strength-fill')).toHaveAttribute('style',/height: 33\.33/);
 const orderBefore=await page.getByRole('button',{name:/正确选项甲|错误选项乙/}).allTextContents();
 await page.getByRole('button',{name:/正确选项甲/}).click();
 await button(page,'很熟悉').click();
 await returnPlan(page);
 await expect(page.getByText(/进入复习 0 题/)).toBeVisible();
 expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(1);
 await page.clock.runFor(125000);
 await selectCard(page,1);
 await expect(page.getByLabel('短时强化 2/3')).toBeVisible();
 await expect(first).toHaveAttribute('data-strength','2');
 await expect(first.getByTestId('learning-strength-fill')).toHaveAttribute('style',/height: 66\.66/);
 expect(await page.getByRole('button',{name:/正确选项甲|错误选项乙/}).allTextContents()).not.toEqual(orderBefore);
 await page.getByRole('button',{name:/正确选项甲/}).click();
 await button(page,'记得').click();
 await returnPlan(page);
 await expect(page.getByText(/进入复习 1 题/)).toBeVisible();
});

test('option shuffle preference can be disabled and persists without resetting progress',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await open(page);await plan(page);
 const toggle=page.getByRole('switch',{name:'随机选项顺序'});
 await expect(toggle).toBeChecked();
 await page.locator('label[for="learning-shuffle-options"]').last().click();
 await expect(toggle).not.toBeChecked();
 await button(page,'开始今日学习').click();
 await button(page,'已记忆，继续').click();
 await returnPlan(page);
 await page.reload();
 await expect(toggle).not.toBeChecked();
 await selectCard(page,1);
 const opts=page.getByRole('button',{name:/正确选项甲|错误选项乙/});
 await expect(opts.nth(0)).toContainText('正确选项甲');
 await expect(opts.nth(1)).toContainText('错误选项乙');
 // 模拟弹层打开后焦点仍留在页面上，数字键不能穿透到背后的选项。
 for(const role of ['menu','dialog']){
   await page.evaluate(role=>{
     const layer=document.createElement('div');
     layer.id='test-shortcut-layer';
     layer.setAttribute('role',role);
     if(role==='dialog')layer.setAttribute('aria-modal','true');
     document.body.append(layer);
   },role);
   await page.keyboard.press('1');
   await expect(page.getByRole('status').filter({hasText:'回答正确'})).toHaveCount(0);
   await page.locator('#test-shortcut-layer').evaluate(el=>el.remove());
 }
 await page.keyboard.press('1');
 await expect(page.getByRole('status').filter({hasText:'回答正确'})).toBeVisible();
 await button(page,'记得').click();
 await returnPlan(page);
 await expect(toggle).not.toBeChecked();
 await page.locator('label[for="learning-shuffle-options"]').last().click();
 await page.reload();
 await expect(toggle).toBeChecked();
});

test('one pending card can be recalled immediately while the suggested interval is counting down',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await open(page);
 await page.getByLabel('考试日期').fill('2026-12-15');
 await button(page,'保存学习计划').click();
 await button(page,'开始今日学习').click();
 await button(page,'已记忆，继续').click();
 await button(page,'立即巩固').click();
 await page.getByRole('button',{name:/正确选项甲/}).click();
 await button(page,'记得').click();
 await expect(page.getByRole('heading',{name:'继续巩固'})).toBeVisible();
 await expect(page.getByText(/建议间隔还剩约/)).toBeVisible();
 await button(page,'立即巩固').click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect(page.getByLabel('短时强化 1/3')).toBeVisible();
 await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
});

test('memory keywords appear only after revealing answers, including reference explanations',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 await page.clock.install({time:t});await page.goto(url+'?keywords=1');
 await expect(page.getByRole('heading',{name:'考试计划'})).toBeVisible();await plan(page);
 await button(page,'开始今日学习').click();
 await expect(page.locator('h2 mark[data-memory-keyword]')).toHaveText('首题');
 await expect(page.locator('mark[data-memory-keyword]').filter({hasText:'测试解析甲'})).toBeVisible();
 await button(page,'已记忆，继续').click();
 await returnPlan(page);await selectCard(page,1);
 await expect(page.locator('mark[data-memory-keyword]')).toHaveCount(0);
 await page.getByRole('button',{name:/正确选项甲/}).click();
 await expect(page.locator('h2 mark[data-memory-keyword]')).toHaveText('首题');
 await expect(page.locator('button mark[data-memory-keyword]')).toHaveText('正确选项甲');
 await expect(page.locator('mark[data-memory-keyword]').filter({hasText:'测试解析甲'})).toBeVisible();
 await button(page,'记得').click();await returnPlan(page);
 await openReport(page);await page.getByRole('button',{name:/^第4题 /}).click();
 await button(page,'学习此题').click();
 await expect(page.locator('h2 mark[data-memory-keyword]')).toHaveText('第四题');
 await expect(page.locator('mark[data-memory-keyword]').filter({hasText:'参考要点辛'})).toBeVisible();
});


test('fullscreen controls stay visible on learning plan and both session layouts without the legend',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await open(page);await plan(page);
  await expect(button(page,'全屏')).toBeVisible();
  await button(page,'开始今日学习').click();
  await expect(button(page,'全屏')).toBeVisible();
  await expect(page.getByLabel('题目状态图例')).toHaveCount(0);
  await expect(page.getByTestId('learning-strength-fill').first()).toBeAttached();
  await page.setViewportSize({width:390,height:844});
  await expect(button(page,'全屏')).toBeVisible();
});

test('translation preference is only effective for the English question bank',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 await page.addInitScript(()=>localStorage.setItem('hf_offline_translate_enabled','true'));
 await page.clock.install({time:t});
 const downloads=[];page.on('request',r=>{if(r.url().includes('/dict/'))downloads.push(r.url());});
 await page.goto(url+'?translation=chinese');await plan(page);await button(page,'开始今日学习').click();
 await expect(page.getByRole('heading',{name:'测试单选：SWOT 分析'})).toBeVisible();
 await expect(page.getByRole('button',{name:/划词翻译/})).toHaveCount(0);
 await expect(page.locator('[title="点击查看离线翻译"]')).toHaveCount(0);
 await expect(page.locator('h2 mark[data-memory-keyword]')).toHaveText('SWOT');
 expect(downloads).toEqual([]);
 expect(await page.evaluate(()=>localStorage.getItem('hf_offline_translate_enabled'))).toBe('true');
 await page.goto(url+'?translation=english');await plan(page);await button(page,'开始今日学习').click();
 await expect(page.getByRole('button',{name:/划词翻译/})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('h2 [title="点击查看离线翻译"]').filter({hasText:'Scotland'})).toBeVisible();
 await page.getByRole('button',{name:/划词翻译/}).click();
 await expect(page.getByRole('button',{name:/划词翻译/})).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('h2 [title="点击查看离线翻译"]')).toHaveCount(0);
 await expect(page.locator('h2 mark[data-memory-keyword]').filter({hasText:'Scotland'})).toBeVisible();
});


test('comparison is gated until recall is answered and search does not advance learning',async({page})=>{
 await open(page);await plan(page);await button(page,'开始今日学习').click();
 const compare=button(page,'题库搜索 / 易混题');
 // Intro already displays its answer; independent recall must still gate comparison.
 await expect(compare).toBeVisible();
 await expect(page.getByTestId('question-card-toolbar').getByRole('button',{name:'题库搜索 / 易混题'})).toBeVisible();
 for(let i=0;i<3;i++)await button(page,'已记忆，继续').click();
 await expect(compare).toBeDisabled();
 await page.getByRole('button',{name:/正确选项甲/}).click();
 await expect(compare).toBeEnabled();
 await expect(compare).toBeVisible();
 await expect(page.getByTestId('question-card-toolbar').getByRole('button',{name:'题库搜索 / 易混题'})).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 await expect(compare).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await compare.click();
 const dialog=page.getByRole('dialog',{name:'题库搜索与易混题对比'});
 await expect(dialog).toBeVisible();
 // An option belonging only to the current question must remain searchable.
 await dialog.getByRole('textbox',{name:'搜索关键词'}).fill('错误选项乙');
 await dialog.getByRole('button',{name:'搜索',exact:true}).click();
 await expect(dialog.getByText('匹配选项：错误选项乙',{exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:/测试单选：首题/}).last().click();
 await expect(dialog.getByText('当前题目 · 单选 · 第一章')).toBeVisible();
 await expect(dialog.getByText(/对比题目 ·/)).toHaveCount(0);
 await dialog.getByRole('button',{name:'返回搜索结果'}).click();
 // A distractor in a different question must also match.
 await dialog.getByRole('textbox',{name:'搜索关键词'}).fill('错误选项戊');
 await dialog.getByRole('button',{name:'搜索',exact:true}).click();
 await expect(dialog.getByText('匹配选项：错误选项戊',{exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:/测试多选：第二题/}).last().click();
 await expect(dialog.getByText('当前题目 · 单选 · 第一章')).toBeVisible();
 await expect(dialog.getByText('对比题目 · 多选 · 第一章')).toBeVisible();
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect(button(page,'记得')).toBeVisible();
});


test('favorite can be toggled during learning and recall without advancing the question',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await open(page);await plan(page);await button(page,'开始今日学习').click();
 const toolbar=page.getByTestId('question-card-toolbar');
 const add=toolbar.getByRole('button',{name:'收藏此题',exact:true});
 const remove=toolbar.getByRole('button',{name:'取消收藏此题',exact:true});
 await expect(add).toBeVisible();
 await add.focus();await page.keyboard.press('Enter');
 await expect(remove).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 for(let i=0;i<3;i++)await button(page,'已记忆，继续').click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect(remove).toBeVisible();
 // The compact toolbar keeps search visible to prevent layout shifts, but recall must not reveal answers.
 await expect(button(page,'题库搜索 / 易混题')).toBeVisible();
 await expect(button(page,'题库搜索 / 易混题')).toBeDisabled();
 await remove.focus();await page.keyboard.press('Space');
 await expect(add).toHaveAttribute('aria-pressed','false');
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'参考答案'})).toHaveCount(0);
});


test('skipping types and individual questions changes the plan without recording an attempt',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 await open(page);
 await page.getByLabel('跳过填空题').check();await page.getByLabel('跳过简答题').check();
 await plan(page);
 await expect(page.getByText('已排除 2 题')).toBeVisible();
 await button(page,'开始今日学习').click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 page.once('dialog',d=>d.accept());await button(page,'跳过此题').click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
 await returnPlan(page);await expect(page.getByText('已排除 3 题')).toBeVisible();
 await page.reload();await expect(page.getByText('已排除 3 题')).toBeVisible();
 await button(page,'手动跳过的题目（1）').click();await button(page,'恢复').click();
 await expect(page.getByText('已排除 2 题')).toBeVisible();
 await page.getByLabel('跳过填空题').uncheck();await page.getByLabel('跳过简答题').uncheck();
 await expect(page.getByText('已排除 0 题')).toBeVisible();
});


test.describe('mobile interrupted touch gestures',()=>{
 test.use({hasTouch:true,viewport:{width:390,height:844}});
 test('restoring the page or exiting fullscreen cannot activate a stale skip or rating click',async({page})=>{
  await open(page);await plan(page);await button(page,'开始今日学习').tap();
  const first=page.getByRole('heading',{name:'测试单选：首题'});
  await expect(first).toBeVisible();
  const skip=button(page,'跳过此题'),next=button(page,'已记忆，继续');
  let dialogs=0;
  page.on('dialog',async d=>{dialogs++;await d.accept();});
  const touch={pointerId:17,pointerType:'touch',isPrimary:true,button:0,clientX:30,clientY:40};
  const stale=async(locator,eventName)=>{
   await locator.dispatchEvent('pointerdown',touch);
   await page.evaluate(name=>document.dispatchEvent(new Event(name)),eventName);
   await locator.dispatchEvent('pointerup',touch);
   await locator.dispatchEvent('click',{detail:1,bubbles:true,cancelable:true});
  };
  await stale(skip,'visibilitychange');
  await stale(next,'fullscreenchange');
  await expect(first).toBeVisible();
  expect(dialogs).toBe(0);
  expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
  await skip.dispatchEvent('pointerdown',touch);
  await skip.dispatchEvent('pointercancel',touch);
  await skip.dispatchEvent('click',{detail:1,bubbles:true,cancelable:true});
  expect(dialogs).toBe(0);
  // A deliberate new touch is accepted immediately, including the first tap after restoration.
  await skip.tap();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  expect(dialogs).toBe(1);
  expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
 });
});


test.describe('wide touch hand layouts',()=>{
 test.use({hasTouch:true,viewport:{width:980,height:440}});
 test('learning controls and question grid swap without advancing the current question',async({page})=>{
  await open(page);await plan(page);await button(page,'开始今日学习').click();
  const first=page.getByRole('heading',{name:'测试单选：首题'});
  const actions=page.locator('[data-wide-study-actions]');
  const sidebar=page.locator('[data-wide-study-sidebar]');
  const question=page.locator('[data-wide-study-grid] > :first-child');
  await expect(first).toBeVisible();
  const left=button(page,'切换为左手布局'),right=button(page,'切换为右手布局');
  await expect(left).toBeVisible();
  await expect.poll(async()=>(await actions.boundingBox()).x-(await question.boundingBox()).x).toBeGreaterThan(0);
  await left.click();await expect(right).toBeVisible();
  await expect.poll(async()=>(await actions.boundingBox()).x-(await question.boundingBox()).x).toBeLessThan(0);
  await expect.poll(async()=>(await sidebar.boundingBox()).x-(await question.boundingBox()).x).toBeGreaterThan(0);
  await expect(first).toBeVisible();
  expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
  await page.reload();await button(page,'继续上次学习').click();
  await expect(right).toBeVisible();await expect(first).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(right).toBeHidden();
  await expect(button(page,'已记忆，继续')).toBeVisible();
  await page.setViewportSize({width:980,height:440});
  await right.click();await expect(left).toBeVisible();
  await expect.poll(async()=>(await actions.boundingBox()).x-(await question.boundingBox()).x).toBeGreaterThan(0);
 });
 test('ordinary quiz uses the same saved preference and mirror rules',async({page})=>{
  await page.goto(url+'?wide-quiz=1');
  const left=button(page,'切换为左手布局'),right=button(page,'切换为右手布局');
  const actions=page.locator('[data-wide-study-actions]'),question=page.locator('[data-wide-study-grid] > :first-child');
  await expect(left).toBeVisible();
  await expect(page.locator('[data-quiz-nav-pill]').getByRole('button',{name:'切换为左手布局'})).toBeVisible();
  await expect(left).toHaveText('左手');
  await expect(page.locator('.wide-quiz-hand-header')).toContainText('答题操作');
  await left.click();await expect(right).toBeVisible();
  await expect.poll(async()=>(await actions.boundingBox()).x-(await question.boundingBox()).x).toBeLessThan(0);
  await page.getByRole('button',{name:'下一题',exact:true}).click();
  await expect(page.getByRole('heading',{name:'测试第2题'})).toBeVisible();
  await expect(right).toBeVisible();
  await page.reload();await expect(right).toBeVisible();
  await expect(right).toHaveText('右手');
  await page.setViewportSize({width:390,height:844});
  await expect(right).toBeHidden();
 });
 test('private question loading keeps the answer card mounted and preserves its scroll state',async({page})=>{
  // A shorter desktop viewport places question 50 outside the visible answer-card area.
  await page.setViewportSize({width:1280,height:600});
  await page.goto(url+'?wide-quiz=1&large=1&private-load-demo=1');
  const sidebar=page.locator('[data-wide-study-sidebar]');
  const scroller=page.getByTestId('quiz-sidebar-scroll');
  await sidebar.locator('[data-qbank-question-index="49"]').evaluate(el=>el.click());
  await expect(sidebar.locator('button[aria-current="true"]')).toHaveAttribute('data-qbank-question-index','49');
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await expect(page.getByTestId('private-question-loading')).toHaveCount(0);
  await scroller.evaluate(el=>{el.dataset.mountProbe='retained';});

  await button(page,'下一题').click();
  await expect(page.getByTestId('private-question-loading')).toBeVisible();
  await expect(scroller).toHaveAttribute('data-mount-probe','retained');
  await expect(sidebar.locator('button[aria-current="true"]')).toHaveAttribute('data-qbank-question-index','50');
  await expect(page.getByTestId('private-question-loading')).toHaveCount(0);
  await expect(scroller).toHaveAttribute('data-mount-probe','retained');
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
});

test('desktop quiz answer card automatically follows the active question in both directions',async({page})=>{
  // A shorter desktop viewport ensures jumping to question 50 requires scrolling.
  await page.setViewportSize({width:1280,height:600});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(url+'?wide-quiz=1&large=1');
  const sidebar=page.locator('[data-wide-study-sidebar]');
  const scroller=page.getByTestId('quiz-sidebar-scroll');
  const active=sidebar.locator('button[aria-current="true"]');
  const expectActiveInside=()=>expect.poll(()=>active.evaluate(el=>{
    const viewport=el.closest('[data-testid="quiz-sidebar-scroll"]').getBoundingClientRect();
    const item=el.getBoundingClientRect();
    return item.top>=viewport.top-1&&item.bottom<=viewport.bottom+1;
  })).toBeTruthy();
  await expect(scroller).toBeVisible();
  await expect.poll(()=>scroller.evaluate(el=>el.scrollHeight>el.clientHeight)).toBeTruthy();
  await expectActiveInside();

  // Trigger the navigation without Playwright scrolling the target button into view first.
  await sidebar.locator('[data-qbank-question-index="49"]').evaluate(el=>el.click());
  await expect(active).toHaveAttribute('data-qbank-question-index','49');
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await expectActiveInside();

  await sidebar.locator('[data-qbank-question-index="0"]').evaluate(el=>el.click());
  await expect(active).toHaveAttribute('data-qbank-question-index','0');
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBe(0);
  await expectActiveInside();
});

test('hand swap animates the actual panels and honors reduced motion',async({page})=>{
  await page.goto(url+'?wide-quiz=1');
  const actions=page.locator('[data-wide-study-actions]'),question=page.locator('[data-wide-study-grid] > :first-child');
  const sidebar=page.locator('[data-wide-study-sidebar]');
  await page.emulateMedia({reducedMotion:'no-preference'});
  const frames=await button(page,'切换为左手布局').evaluate(el=>{
   el.click();
   const root=el.closest('[data-wide-study]');
   return [...root.querySelectorAll('[data-wide-study-sidebar],[data-wide-study-grid] > :first-child,[data-wide-study-actions]')].map(panel=>
    panel.getAnimations().find(animation=>animation.id==='qbank-wide-hand-swap')?.effect.getKeyframes()[0].translate??null);
  });
  expect(frames).toHaveLength(3);
  expect(frames.every(frame=>frame!==null&&parseFloat(frame)!==0)).toBe(true);
  await expect.poll(async()=>(await actions.boundingBox()).x-(await question.boundingBox()).x).toBeLessThan(0);
  await expect.poll(async()=>(await sidebar.boundingBox()).x-(await question.boundingBox()).x).toBeGreaterThan(0);
  await expect.poll(()=>page.evaluate(()=>document.getAnimations().filter(a=>a.id==='qbank-wide-hand-swap').length)).toBe(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await button(page,'切换为右手布局').click();
  await expect(button(page,'切换为左手布局')).toBeVisible();
  expect(await page.evaluate(()=>document.getAnimations().filter(a=>a.id==='qbank-wide-hand-swap').length)).toBe(0);
  expect((await actions.boundingBox()).x).toBeGreaterThan((await question.boundingBox()).x);
 });
 test('memorize mode uses the same labeled hand switch as learning',async({page})=>{
 await page.goto(url+'?wide-quiz=memorize');
 const left=button(page,'切换为左手布局'),right=button(page,'切换为右手布局');
 await expect(page.locator('.wide-quiz-hand-header')).toContainText('背题操作');
 await expect(left).toHaveText('左手');
 await left.click();await expect(right).toHaveText('右手');
 await page.getByRole('button',{name:'记住了，下一题',exact:true}).click();
 await expect(page.getByRole('heading',{name:'测试第2题'})).toBeVisible();
 await expect(right).toBeVisible();
});
});
test('desktop mouse layout hides the hand switch even when a left preference exists',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 await page.addInitScript(()=>localStorage.setItem('qbank-wide-study-hand','left'));
 await page.goto(url+'?wide-quiz=1');
 await expect(button(page,'切换为右手布局')).toBeHidden();
 expect((await page.locator('[data-wide-study-actions]').boundingBox()).x).toBeGreaterThan((await page.locator('[data-wide-study-grid] > :first-child').boundingBox()).x);
});


test('status actions adapt to actual toolbar width and briefly reveal feedback after toggling',async({page})=>{
 await page.setViewportSize({width:1100,height:800});
 await page.goto(url+'?toolbar=1');
 const toolbar=page.getByTestId('question-card-toolbar');
 const favorite=toolbar.locator('[data-question-favorite]');
 const mastery=toolbar.getByRole('button',{name:'标记为已掌握'});
 const labelWidth=locator=>locator.locator('.question-status-label').evaluate(el=>el.getBoundingClientRect().width);
 await expect(toolbar).toHaveAttribute('data-question-toolbar-compact','false');
 await expect.poll(()=>labelWidth(favorite)).toBeGreaterThan(0);
 await page.setViewportSize({width:390,height:844});
 await expect(toolbar).toHaveAttribute('data-question-toolbar-compact','true');
 await expect.poll(()=>labelWidth(favorite)).toBe(0);
 await expect.poll(()=>labelWidth(mastery)).toBe(0);
 await favorite.click();
 await expect(favorite).toHaveAttribute('aria-pressed','true');
 await expect(favorite).toHaveAttribute('data-status-expanded','true');
 await expect(favorite.locator('.question-status-label')).toHaveText('已收藏');
 await expect.poll(()=>labelWidth(favorite)).toBeGreaterThan(0);
 await expect(favorite).toHaveAttribute('data-status-expanded','false');
 await expect.poll(()=>labelWidth(favorite)).toBe(0);
 await mastery.click();
 const mastered=toolbar.getByRole('button',{name:'取消标记已掌握'});
 await expect(mastered).toHaveAttribute('aria-pressed','true');
 await expect(mastered.locator('.question-status-label')).toHaveText('已掌握');
 await expect.poll(()=>labelWidth(mastered)).toBeGreaterThan(0);
 await expect(mastered).toHaveAttribute('data-status-expanded','false');
 await expect.poll(()=>labelWidth(mastered)).toBe(0);
 await expect(favorite).toHaveAttribute('aria-pressed','true');
 await page.setViewportSize({width:1100,height:800});
 await expect(toolbar).toHaveAttribute('data-question-toolbar-compact','false');
 await expect.poll(()=>labelWidth(favorite)).toBeGreaterThan(0);
 await expect.poll(()=>labelWidth(mastered)).toBeGreaterThan(0);
});

 
test('题库三段导航在窄屏折叠，展开后可导航并自动关闭',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await page.goto(url+'?dashboard');
  const header=page.locator('[data-app-nav]');
  const bank=header.locator('[data-current-bank]');
  const back=header.getByRole('button',{name:'返回上一级',exact:true});
  const toggle=header.getByRole('button',{name:/主导航/});
  const switcher=bank.getByRole('button',{name:'切换题库：测试课程完整名称'});
  await expect(back).toBeVisible();
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(switcher).toBeVisible();
  await expect(switcher).toHaveAttribute('aria-expanded','false');
  for(const width of [320,390,768,900,1280]){
    await page.setViewportSize({width,height:844});
    const primary=await header.locator('.app-nav-primary').boundingBox();
    const middle=await bank.boundingBox();
    const tools=await header.locator('.app-nav-tools').boundingBox();
    expect(Math.abs(primary.y-middle.y)).toBeLessThan(1);
    expect(Math.abs(tools.y-middle.y)).toBeLessThan(1);
    expect(primary.x+primary.width).toBeLessThanOrEqual(middle.x);
    expect(middle.x+middle.width).toBeLessThanOrEqual(tools.x);
    expect(tools.x+tools.width).toBeLessThanOrEqual(width);
    const geometry=await header.locator('.app-nav-block').evaluateAll(nodes=>nodes.map(el=>{
      const style=getComputedStyle(el);
      return {height:el.getBoundingClientRect().height,radius:style.borderTopLeftRadius,padding:style.paddingTop};
    }));
    expect(geometry).toEqual(Array(3).fill({height:52,radius:'26px',padding:'3px'}));
    const controls=await header.locator('.app-nav-brand > a, .app-nav-bank > button, .app-nav-bank-back, .app-nav-bank-toggle, .app-nav-tabs nav > a, .app-nav-tools > button, .app-nav-tools > a, .app-nav-tools > div > button, .app-nav-tools [data-nav-sync-status]').evaluateAll(nodes=>nodes.filter(el=>el.getClientRects().length).map(el=>{
      const rect=el.getBoundingClientRect(),outer=el.closest('.app-nav-block').getBoundingClientRect();
      return {height:rect.height,radius:getComputedStyle(el).borderTopLeftRadius,centerError:Math.abs((rect.top+rect.height/2)-(outer.top+outer.height/2))};
    }));
    expect(controls.length).toBeGreaterThan(2);
    expect(controls.every(control=>control.height===44&&control.radius==='22px'&&control.centerError<1)).toBeTruthy();
  }
  // 窄屏下验证独立返回按钮与快捷切换题库下拉菜单交互。
  await page.setViewportSize({width:390,height:844});
  const fixtureRoot=page.locator('[data-bank-back-count]');
  await expect(fixtureRoot).toHaveAttribute('data-bank-back-count','0');
  await switcher.click();
  await expect(fixtureRoot).toHaveAttribute('data-bank-back-count','0');
  await expect(switcher).toHaveAttribute('aria-expanded','true');
  const bankMenu=header.locator('#nav-bank-switcher-menu');
  await expect(bankMenu).toBeVisible();
  await expect(bankMenu.getByRole('menuitemradio',{name:'测试课程'})).toHaveAttribute('aria-checked','true');
  await expect(bankMenu.getByRole('menuitem',{name:'前往题库广场'})).toBeVisible();
  const narrowMenuBox=await bankMenu.boundingBox();
  expect(narrowMenuBox.x).toBeGreaterThanOrEqual(0);
  expect(narrowMenuBox.x+narrowMenuBox.width).toBeLessThanOrEqual(390);
  await bankMenu.getByRole('menuitemradio',{name:'文物精品'}).click();
  await expect(bankMenu).toHaveCount(0);
  const switchedTrigger=bank.getByRole('button',{name:'切换题库：文物精品与中国文化'});
  await expect(switchedTrigger).toBeVisible();
  await switchedTrigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(bankMenu).toBeVisible();
  await expect(bankMenu.getByRole('menuitemradio',{name:'测试课程'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(bankMenu).toHaveCount(0);
  await expect(switchedTrigger).toBeFocused();
  await switchedTrigger.click();
  await expect(bankMenu).toBeVisible();
  await page.mouse.click(350,400);
  await expect(bankMenu).toHaveCount(0);
  await back.click();
  await expect(fixtureRoot).toHaveAttribute('data-bank-back-count','1');
  await page.setViewportSize({width:768,height:844});
  await expect(header.locator('[data-fullscreen-control="inline"]')).toHaveCount(0);
  const settings=header.getByRole('button',{name:'设置',exact:true});
  await settings.click();
  await expect(header.getByRole('menuitem',{name:'全屏',exact:true})).toBeVisible();
  // 与练习页相同，在 window 上确认 Esc 已由设置菜单处理。
  await page.evaluate(()=>window.addEventListener('keydown',event=>{
    window.settingsEscapeHandled=event.defaultPrevented;
  },{once:true}));
  await page.keyboard.press('Escape');
  expect(await page.evaluate(()=>window.settingsEscapeHandled)).toBe(true);
  await expect(settings).toBeFocused();
  await toggle.click();
  const menu=header.locator('#compact-bank-navigation');
  await expect(menu.getByRole('link',{name:'首页',exact:true})).toBeVisible();
  await expect(menu.getByRole('link',{name:'题库',exact:true})).toHaveAttribute('aria-current','page');
  await expect(menu.getByRole('link',{name:'账号',exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.mouse.click(700,350);
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await toggle.click();
  await menu.getByRole('link',{name:'数据',exact:true}).click();
  await expect.poll(()=>new URL(page.url()).hash).toBe('#/report');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await page.setViewportSize({width:1280,height:800});
  await expect(toggle).toBeHidden();
  await expect(back).toBeVisible();
  await expect(header.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'首页',exact:true})).toBeVisible();
  await expect(bank).toBeVisible();
  await switchedTrigger.click();
  const desktopMenuBox=await bankMenu.boundingBox();
  expect(desktopMenuBox.x).toBeGreaterThanOrEqual(0);
  expect(desktopMenuBox.x+desktopMenuBox.width).toBeLessThanOrEqual(1280);
  await page.keyboard.press('Escape');
  await expect(header.locator('[data-fullscreen-control="inline"]')).toBeVisible();
  await settings.click();
  await expect(header.getByRole('menuitem',{name:'全屏',exact:true})).toHaveCount(0);
});

test('课程页与更新弹窗共享安全区且内部内容可滚动',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(url+'?dashboard');
  await page.evaluate(()=>{
    document.documentElement.style.setProperty('--qbank-safe-top','59px');
    document.documentElement.style.setProperty('--qbank-safe-bottom','34px');
  });
  const header=page.locator('header').first();
  const search=page.getByTitle('搜索题目');
  await expect(search).toBeVisible();
  // 全局导航栏紧贴安全区顶部（原课程页头在安全区下方再留 16px 内边距）。
  await expect.poll(async()=>Math.round((await header.boundingBox()).y)).toBe(59);
  const scroll=page.locator('#root');
  await expect.poll(()=>scroll.evaluate(el=>el.scrollHeight>el.clientHeight)).toBeTruthy();
  await scroll.evaluate(el=>el.scrollTo({top:2,behavior:'instant'}));
  await expect(header).toHaveAttribute('data-scrolled','true');
  await scroll.evaluate(el=>el.scrollTo({top:0,behavior:'instant'}));
  await expect(header).toHaveAttribute('data-scrolled','false');
  await scroll.evaluate(el=>el.scrollTop=500);
  await expect.poll(()=>scroll.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await expect(header).toHaveAttribute('data-scrolled','true');
  await search.click();
  const modal=page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect.poll(async()=>{const b=await modal.boundingBox();return b.y>=59 && b.y+b.height<=810;}).toBeTruthy();
  await expect(modal.getByRole('heading',{name:'新功能'})).toBeVisible();
  await expect(modal.locator('strong').filter({hasText:'题库速览'})).toBeVisible();
  await expect(modal.getByRole('link',{name:'#91',exact:true})).toHaveAttribute('href','https://github.com/Junpgle/HFUT-QuestionBank/pull/91');
  await expect(modal.getByRole('link',{name:'@Junpgle',exact:true})).toHaveAttribute('href','https://github.com/Junpgle');
  await expect(modal.getByRole('link',{name:'查看完整更新日志'})).toHaveAttribute('target','_blank');
  await expect(modal).not.toContainText('internal release marker');
  await expect(modal.locator('script')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>window.qbankUnsafeRelease)).toBeUndefined();
  await button(page,'展开全部').click();
  await modal.getByText('详细说明',{exact:true}).click();
  await expect(modal.getByText('安全 HTML',{exact:true})).toBeVisible();
  await expect(button(page,'暂不更新')).toBeInViewport();
  await button(page,'暂不更新').click();
  await expect(modal).toHaveCount(0);
});

test('刷题、背题和智能学习的底部操作位于系统手势区上方',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    const set=()=>{document.documentElement.style.setProperty('--qbank-safe-top','59px');document.documentElement.style.setProperty('--qbank-safe-bottom','34px');};
    if(document.documentElement)set();else document.addEventListener('DOMContentLoaded',set,{once:true});
  });
  for(const mode of ['quiz','memorize']){
    await page.goto(url+'?wide-quiz='+mode);
    const layout=page.locator('[data-wide-study="quiz"]');
    await expect.poll(async()=>Math.round((await layout.boundingBox()).y)).toBe(59);
    await expect.poll(async()=>Math.round((await layout.boundingBox()).height)).toBe(751);
    const action=button(page,mode==='quiz'?'下一题':'记住了');
    const visibleAction=action.filter({visible:true});
    await expect(visibleAction).toBeVisible();
    await expect.poll(async()=>{const b=await visibleAction.boundingBox();return b.y+b.height<=810;}).toBeTruthy();
    await visibleAction.click();
    await expect(page.getByRole('heading',{name:'测试第2题'})).toBeVisible();
  }
  await open(page);await plan(page);
  await button(page,'开始今日学习').click();
  const learning=page.locator('[data-wide-study="learning"]');
  await expect.poll(async()=>Math.round((await learning.boundingBox()).y)).toBe(59);
  await expect.poll(async()=>Math.round((await learning.boundingBox()).height)).toBe(751);
  const next=button(page,'已记忆，继续').filter({visible:true});
  await expect(next).toBeVisible();
  await expect.poll(async()=>{const b=await next.boundingBox();return b.y+b.height<=810;}).toBeTruthy();
  await next.click();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
});

test('question content moves in the navigation direction, indicator follows, and reduced motion is respected',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.addInitScript(()=>{
  window.__questionMotion=[];
  const original=Element.prototype.animate;
  Element.prototype.animate=function(frames,options){
   if(this.hasAttribute('data-qbank-question-content'))window.__questionMotion.push(frames[0].translate);
   return original.call(this,frames,options);
  };
 });
 await page.goto(url+'?wide-quiz=1&motion-demo=1');
 const indicator=page.locator('[data-qbank-question-indicator]');
 await expect(indicator).toBeVisible();
 const first=await indicator.evaluate(el=>el.style.transform);
 await page.getByRole('button',{name:/错误选项乙/}).click();
 await expect(page.locator('[data-qbank-option-result="wrong"]')).toHaveCount(1);
 await expect(page.locator('[data-qbank-option-result="correct"]')).toHaveCount(1);
 await button(page,'下一题').filter({visible:true}).click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>window.__questionMotion.at(-1))).toBe('12px 0');
 await expect.poll(()=>indicator.evaluate(el=>el.style.transform)).not.toBe(first);
 await button(page,'上一题').filter({visible:true}).click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>window.__questionMotion.at(-1))).toBe('-12px 0');
 await expect.poll(()=>indicator.evaluate(el=>el.style.transform)).toBe(first);
 await page.emulateMedia({reducedMotion:'reduce'});
 const count=await page.evaluate(()=>window.__questionMotion.length);
 await button(page,'下一题').filter({visible:true}).click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 expect(await page.evaluate(()=>window.__questionMotion.length)).toBe(count);
});

test('horizontal swipe on question heading navigates without answering; vertical swipe does not',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(url+'?wide-quiz=1&motion-demo=1');
 const title=page.locator('[data-qbank-swipe]');
 const swipe=async(dx,dy)=>title.evaluate((el,{dx,dy})=>{
  const dispatch=(type,x,y,end=false)=>{
   const touch=new Touch({identifier:1,target:el,clientX:x,clientY:y});
   el.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:end?[]:[touch],changedTouches:[touch]}));
  };
  dispatch('touchstart',180,100);dispatch('touchmove',180+dx,100+dy);dispatch('touchend',180+dx,100+dy,true);
 },{dx,dy});
 await swipe(-12,100);
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await swipe(-100,5);
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 await expect(page.locator('[data-qbank-option-result="correct"]')).toHaveCount(0);
 await swipe(100,5);
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
});
test('search results retain their DOM identity and completion shows actual statistics',async({page})=>{
 await page.goto(url+'?motion-fixture=1');
 const result=page.locator('[data-qbank-result-key="MG-1"]');
 await result.evaluate(el=>el.dataset.testIdentity='kept');
 await button(page,'重排结果').click();
 await expect(result).toHaveAttribute('data-test-identity','kept');
 await expect(page.locator('[data-qbank-result-key]').first()).toHaveAttribute('data-qbank-result-key','MG-3');
 await button(page,'打开结算').click();
 const dialog=page.getByRole('dialog',{name:'本组练习完成！'});
 await expect(dialog).toBeVisible();
 await expect(dialog.getByText('75%',{exact:true}).first()).toHaveText('75%');
 await button(page,'返回课程主页').click();
 await expect(dialog).toHaveCount(0);
});

test('explanation collapses and expands without changing the current learning question',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await open(page);await plan(page);await button(page,'开始今日学习').click();
 const question=page.getByRole('heading',{name:'测试单选：首题'});
 await expect(question).toBeVisible();
 const collapse=button(page,'收起解析'),expand=button(page,'展开解析');
 const content=page.locator('[data-qbank-collapse]');
 await expect(collapse).toHaveAttribute('aria-expanded','true');
 await collapse.focus();await page.keyboard.press('Enter');
 await expect(expand).toHaveAttribute('aria-expanded','false');
 await expect(content).toHaveAttribute('inert','');
 await expect.poll(()=>content.evaluate(el=>el.getBoundingClientRect().height)).toBeLessThan(1);
 await expect(question).toBeVisible();
 expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expand.click();
 await expect(collapse).toHaveAttribute('aria-expanded','true');
 await expect(content).not.toHaveAttribute('inert','');
 await expect(content.getByText('测试解析甲')).toBeVisible();
 await expect(question).toBeVisible();
});

test.describe('motion interruption',()=>{
 test.use({hasTouch:true,viewport:{width:980,height:440}});
 test('rapid hand reversal and rotation do not leave stale transforms or change the question',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(url+'?wide-quiz=1');
  const toggle=page.locator('[data-wide-hand]');
  await toggle.evaluate(el=>{el.click();el.click();el.click();});
  await expect(toggle).toHaveAttribute('data-wide-hand','left');
  await page.setViewportSize({width:390,height:844});
  await expect(toggle).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>document.getAnimations().filter(a=>a.id==='qbank-wide-hand-swap').length)).toBe(0);
  await expect(page.getByRole('heading',{name:'测试第1题'})).toBeVisible();
  await page.setViewportSize({width:980,height:440});
  await expect(toggle).toBeVisible();
  await expect.poll(async()=>(await page.locator('[data-wide-study-actions]').boundingBox()).x-(await page.locator('[data-wide-study-grid] > :first-child').boundingBox()).x).toBeLessThan(0);
  await toggle.evaluate(el=>el.click());
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(()=>page.evaluate(()=>document.getAnimations().filter(a=>a.id==='qbank-wide-hand-swap').length)).toBe(0);
  await expect(toggle).toHaveAttribute('data-wide-hand','right');
 });
});

test('closing the completion dialog during a motion preference change closes exactly once',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(url+'?motion-fixture=1');
 await button(page,'打开结算').click();
 const dialog=page.getByRole('dialog',{name:'本组练习完成！'});
 await expect(dialog).toBeVisible();
 await button(page,'返回课程主页').evaluate(el=>el.click());
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(dialog).toHaveCount(0);
 await button(page,'打开结算').click();
 await expect(dialog).toBeVisible();
 await button(page,'返回课程主页').click();
 await expect(dialog).toHaveCount(0);
});

test('interrupted touch cannot navigate after app backgrounding or a question change',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(url+'?wide-quiz=1&motion-demo=1');
 const heading=page.locator('[data-qbank-swipe]');
 const start=()=>heading.evaluate(el=>{
  const send=(type,x)=>{const touch=new Touch({identifier:17,target:el,clientX:x,clientY:100});el.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:[touch],changedTouches:[touch]}));};
  send('touchstart',180);send('touchmove',80);
 });
 const end=()=>heading.evaluate(el=>{
  const touch=new Touch({identifier:17,target:el,clientX:70,clientY:100});
  el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[touch]}));
 });
 await start();
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 await end();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await start();
 await button(page,'下一题').filter({visible:true}).click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 await end();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 expect(await heading.evaluate(el=>el.style.getPropertyValue('--qbank-swipe-x'))).toBe('');
});
test('external animation cancellation still completes the modal close',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(url+'?motion-fixture=1');
 await button(page,'打开结算').click();
 const dialog=page.getByRole('dialog',{name:'本组练习完成！'});
 await expect(dialog).toBeVisible();
 await button(page,'返回课程主页').evaluate(el=>el.click());
 await dialog.evaluate(el=>el.getAnimations().forEach(a=>a.cancel())).catch(()=>{});
 await expect(dialog).toHaveCount(0);
});

test('moving to another question resets its scroll position but answering does not',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(url+'?wide-quiz=1&motion-demo=1&long-panel=1');
 const scroller=page.getByTestId('quiz-question-scroll');
 await page.getByRole('button',{name:/错误选项乙/}).click();
 await expect(page.locator('[data-qbank-option-result="wrong"]')).toHaveCount(1);
 await scroller.evaluate(el=>{el.scrollTop=700;});
 await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(500);
 await button(page,'下一题').filter({visible:true}).click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBe(0);
 await scroller.evaluate(el=>{el.scrollTop=600;});
 await button(page,'上一题').filter({visible:true}).click();
 await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
 await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBe(0);
});

test('revisiting a previously answered question keeps its result without replaying the wrong-answer shake',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(url+'?wide-quiz=1&motion-demo=1&preserve-answers=1');
 await page.getByRole('button',{name:/错误选项乙/}).click();
 const wrong=page.locator('[data-qbank-option-result="wrong"]');
 await expect(wrong).toHaveAttribute('data-qbank-live-feedback','true');
 await button(page,'下一题').filter({visible:true}).click();
 await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
 await button(page,'上一题').filter({visible:true}).click();
 await expect(wrong).toHaveCount(1);
 await expect(wrong).not.toHaveAttribute('data-qbank-live-feedback','true');
 expect(await wrong.evaluate(el=>el.getAnimations().some(a=>a.animationName==='qbank-wrong'))).toBe(false);
});


test('search stays icon-only and its first-use guide opens search once',async({page})=>{
  await page.goto(url+'?dashboard');
  const search=page.getByTitle('搜索题目');
  await expect(search).toBeVisible();
  await expect(search).toHaveAttribute('aria-label','搜索题目');
  const guide=page.locator('[data-testid="guide-search"]:visible');
  await expect(guide).toBeVisible();
  await guide.getByRole('button',{name:'立即试试'}).click();
  await expect(guide).toHaveCount(0);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-testid="guide-search"]:visible')).toHaveCount(0);
  await expect(page.getByTitle('搜索题目')).toBeVisible();
});

test('similar-question guide points to aggregation and stays dismissed after reload',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.goto(url+'?browse=1');
  const guide=page.locator('[data-testid="guide-browse-similar"]:visible');
  await expect(guide).toBeVisible();
  await guide.getByRole('button',{name:'试试聚合'}).click();
  await expect(guide).toHaveCount(0);
  await expect(page.getByRole('button',{name:'相似题聚合'})).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('[data-testid="guide-browse-similar"]:visible')).toHaveCount(0);
});

test('wrong-answer and favorite guides are contextual, independent and one-time',async({page})=>{
  await page.goto(url+'?guide-actions=1');
  await button(page,'模拟答错').click();
  const wrong=page.getByTestId('guide-wrong');
  const favorite=page.getByTestId('guide-favorite');
  await expect(wrong).toBeVisible();
  await button(page,'模拟收藏').click();
  await expect(favorite).toBeVisible();
  await expect(wrong).toBeVisible();
  await wrong.getByRole('button',{name:'知道了'}).click();
  await expect(wrong).toHaveCount(0);
  await page.reload();
  await button(page,'模拟答错').click();
  await button(page,'模拟收藏').click();
  await expect(page.getByTestId('guide-wrong')).toHaveCount(0);
  await expect(page.getByTestId('guide-favorite')).toHaveCount(0);
});


const responsiveGuideViewports=[
  {name:'phone 375px',width:375,height:812},
  {name:'phone 390px',width:390,height:844},
  {name:'phone 430px',width:430,height:932},
  {name:'tablet 768px',width:768,height:1024},
  {name:'desktop 1280px',width:1280,height:800},
  {name:'wide desktop 1920px',width:1920,height:1080},
  {name:'phone landscape 844px',width:844,height:390},
  {name:'phone landscape 932px',width:932,height:430},
];

async function expectGuideInsideViewport(page,locator,label){
  await expect(locator).toBeVisible();
  const rect=await locator.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
  });
  const viewport=await page.evaluate(()=>({
    width:window.innerWidth,
    height:window.innerHeight,
    documentWidth:document.documentElement.scrollWidth,
  }));
  expect(rect.left, label+' left edge').toBeGreaterThanOrEqual(0);
  expect(rect.top, label+' top edge').toBeGreaterThanOrEqual(0);
  expect(rect.right, label+' right edge').toBeLessThanOrEqual(viewport.width+1);
  expect(rect.bottom, label+' bottom edge').toBeLessThanOrEqual(viewport.height+1);
  expect(viewport.documentWidth, label+' document horizontal overflow').toBeLessThanOrEqual(viewport.width+1);
}

test('responsive search guide stays inside phone, tablet and desktop viewports',async({page})=>{
  await page.goto(url+'?dashboard');
  for(const viewport of responsiveGuideViewports){
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    await page.evaluate(()=>localStorage.clear());
    await page.reload();
    const guide=page.locator('[data-testid="guide-search"]');
    await expectGuideInsideViewport(page,guide,'search guide at '+viewport.name);
    await expect(page.getByTitle('搜索题目')).toBeVisible();
  }
});

test('responsive similar-question guide stays inside phone, tablet and desktop viewports',async({page})=>{
  await page.goto(url+'?browse=1');
  for(const viewport of responsiveGuideViewports){
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    await page.evaluate(()=>localStorage.clear());
    await page.reload();
    const guide=page.locator('[data-testid="guide-browse-similar"]:visible');
    await expectGuideInsideViewport(page,guide,'similar-question guide at '+viewport.name);
  }
});

test('wrong-answer and favorite toasts stay inside every viewport without overlapping',async({page})=>{
  await page.goto(url+'?guide-actions=1');
  for(const viewport of responsiveGuideViewports){
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    await page.evaluate(()=>localStorage.clear());
    await page.reload();
    await button(page,'模拟答错').click();
    await button(page,'模拟收藏').click();
    const wrong=page.getByTestId('guide-wrong');
    const favorite=page.getByTestId('guide-favorite');
    await expectGuideInsideViewport(page,wrong,'wrong-answer toast at '+viewport.name);
    await expectGuideInsideViewport(page,favorite,'favorite toast at '+viewport.name);
    const [wrongBox,favoriteBox]=await Promise.all([wrong.boundingBox(),favorite.boundingBox()]);
    expect(wrongBox.y+wrongBox.height, 'toasts should not overlap at '+viewport.name).toBeLessThanOrEqual(favoriteBox.y+1);
  }
});

test('mobile infinite cram keeps stem and toolbar geometry stable through reveal and favorite feedback',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.clock.install({time:new Date('2026-12-05T02:00:00Z')});
  await page.goto(url+'?keywords=1');
  await page.getByRole('button',{name:/^无限突击/}).click();
  const toolbar=page.getByTestId('question-card-toolbar');
  const stem=page.getByRole('heading',{name:'测试单选：首题'});
  const compare=toolbar.getByRole('button',{name:'题库搜索 / 易混题'});
  const favorite=toolbar.locator('[data-question-favorite]');
  await expect(stem).toBeVisible();
  await expect(compare).toBeDisabled();
  await expect(toolbar).toHaveAttribute('data-question-toolbar-compact','true');
  const measure=()=>toolbar.evaluate(el=>{
    const heading=el.parentElement.querySelector('[data-qbank-question-content] h2');
    const a=el.getBoundingClientRect(),b=heading.getBoundingClientRect();
    return {height:a.height,stemOffset:b.top-a.top,favoriteWidth:el.querySelector('[data-question-favorite]').getBoundingClientRect().width};
  });
  const before=await measure();
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed','true');
  await expect(favorite).toHaveAttribute('data-status-expanded','true');
  expect(await measure()).toEqual(before);
  await page.getByRole('button',{name:/正确选项甲/}).click();
  await expect(compare).toBeEnabled();
  expect(await measure()).toEqual(before);
  await page.clock.runFor(1600);
  await expect(favorite).toHaveAttribute('data-status-expanded','false');
  expect(await measure()).toEqual(before);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('mobile infinite cram correction dialog keeps submit reachable without rating the question',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    localStorage.setItem('auth_token','test-token');
    localStorage.setItem('user_info',JSON.stringify({id:1,username:'测试同学'}));
  });
  const submissions=[];
  await page.route('**/question-corrections',async route=>{
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    submissions.push(route.request().postDataJSON());
    await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({success:true})});
  });
  await page.clock.install({time:new Date('2026-12-05T02:00:00Z')});
  await page.goto(url);
  await page.getByRole('button',{name:/^无限突击/}).click();
  await page.getByRole('button',{name:/正确选项甲/}).click();
  const scroll=page.getByTestId('learning-content-scroll');
  const footer=page.getByTestId('learning-mobile-footer');
  await expect(footer).toBeVisible();
  await expect.poll(async()=>{
    const [content,bar]=await Promise.all([scroll.boundingBox(),footer.boundingBox()]);
    return !!(content&&bar&&bar.height>0&&content.y+content.height<=bar.y+1);
  }).toBeTruthy();
  await button(page,'反馈勘误').click();
  const dialog=page.getByRole('dialog',{name:'提交题目勘误'});
  await expect(dialog).toBeVisible();
  const submit=dialog.getByRole('button',{name:'提交勘误',exact:true});
  await expect(submit).toBeDisabled();
  await dialog.getByPlaceholder('请填写可直接替换原解析的内容').fill('测试新的完整解析');
  await dialog.getByPlaceholder('说明错误之处，并尽量提供学习通原始判分、教材或课件依据').fill('测试教材依据');
  await dialog.getByRole('checkbox',{name:/我单独同意/}).check();
  await expect(submit).toBeEnabled();
  for(const size of [{width:390,height:844},{width:375,height:500}]){
    await page.setViewportSize(size);
    await expect.poll(()=>submit.evaluate(el=>{
      const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.bottom<=innerHeight&&r.top>=0&&el.contains(hit);
    })).toBeTruthy();
  }
  await submit.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('已提交，等待维护者审核 PR。')).toBeVisible();
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toMatchObject({questionId:'MG-1',publishConsent:true,contributor:'测试同学'});
  expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(0);
  await expect(page.getByRole('heading',{name:'测试单选：首题'})).toBeVisible();
});


test('infinite cram preserves per-question streak across navigation and shared history refresh',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.clock.install({time:new Date('2026-12-05T02:00:00Z')});
  await page.goto(url+'?cram-history=1');
  for(const type of ['多选题','填空题','简答题'])await page.getByLabel('跳过'+type).check();
  await page.getByRole('button',{name:/^无限突击/}).click();
  const streak=page.getByTestId('cram-question-streak');
  const first=page.getByRole('heading',{name:'测试单选：首题'});
  const fifth=page.getByRole('heading',{name:'测试判断：第五题'});
  const right=page.getByRole('button',{name:/正确选项甲/});
  const forget=async()=>{await button(page,'忘记了，查看答案').click();await button(page,'重新学习').click();await button(page,'已重新记忆，继续').click();};
  await expect(first).toBeVisible();
  await expect(streak).toHaveText('本题连续记得 0 次');
  await right.click();
  await expect(streak).toHaveText('本题连续记得 0 次');
  await button(page,'记得').click();
  await expect(fifth).toBeVisible();
  await button(page,'上一题').click();
  await expect(first).toBeVisible();
  await expect(streak).toHaveText('本题连续记得 1 次');
  await button(page,'回到当前题').click();
  await page.evaluate(()=>window.__clearCramHistory());
  await page.clock.runFor(1000);
  await button(page,'上一题').click();
  await expect(streak).toHaveText('本题连续记得 1 次');
  await button(page,'回到当前题').click();
  await forget();
  await expect(first).toBeVisible();
  await expect(streak).toHaveText('本题连续记得 1 次');
  await page.clock.runFor(1000);
  await right.click();
  await button(page,'很熟悉').click();
  await expect(fifth).toBeVisible();
  await button(page,'上一题').click();
  await expect(first).toBeVisible();
  await expect(streak).toHaveText('本题连续记得 2 次');
  await button(page,'回到当前题').click();
  await page.clock.runFor(1000);
  await forget();
  await expect(first).toBeVisible();
  await page.clock.runFor(1000);
  await forget();
  await expect(fifth).toBeVisible();
  await button(page,'上一题').click();
  await expect(first).toBeVisible();
  await expect(streak).toHaveText('本题连续记得 0 次');
  expect(await page.evaluate(()=>window.__learningAttempts.length)).toBe(5);
});


test('mobile question stays top aligned and long content remains reachable with the quick card',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>localStorage.setItem('qbank-mobile-question-position','bottom'));
  await page.goto(url+'?wide-quiz=1&mobile-layout=1&long-panel=1');
  const scroll=page.getByTestId('quiz-question-scroll');
  const footer=page.getByTestId('quiz-mobile-footer');
  const heading=page.getByRole('heading',{name:'测试单选：首题'});
  await expect(heading).toBeInViewport();
  await expect(page.getByTestId('mobile-quick-answers')).toBeVisible();
  await expect(page.getByRole('button',{name:/切换为(顶部|底部)答题布局/})).toHaveCount(0);
  expect(await scroll.evaluate(el=>el.scrollTop)).toBe(0);
  await expect.poll(async()=>{const [a,b]=await Promise.all([scroll.boundingBox(),footer.boundingBox()]);return a.y+a.height<=b.y+1;}).toBeTruthy();
  await scroll.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await expect.poll(()=>scroll.evaluate(el=>el.scrollTop)).toBeGreaterThan(500);
  await expect(page.getByTestId('mobile-quick-answers')).toBeInViewport();
});


test('mobile quick answer card shares shuffled learning options, multi selection and rating without covering content',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.clock.install({time:new Date('2026-12-05T02:00:00Z')});
  await page.goto(url);
  await page.getByRole('button',{name:/^无限突击/}).click();
  const quick=page.getByTestId('mobile-quick-answers');
  const scroll=page.getByTestId('learning-content-scroll'),footer=page.getByTestId('learning-mobile-footer');
  const choose=async(text)=>{
    const letter=(await page.getByRole('button',{name:new RegExp(text)}).locator('div').first().textContent()).trim();
    await quick.getByRole('button',{name:'快捷选择 '+letter,exact:true}).click();
  };
  await expect(quick).toBeVisible();
  await expect(quick).toHaveAttribute('data-qbank-collapse','open');
  const beforeHeight=(await scroll.boundingBox()).height;
  await expect.poll(async()=>{const [a,b]=await Promise.all([scroll.boundingBox(),footer.boundingBox()]);return a.y+a.height<=b.y+1;}).toBeTruthy();
  await choose('正确选项甲');
  await expect(page.locator('[data-quiz-option][data-qbank-option-result="correct"]')).toHaveCount(1);
  await expect(quick.locator('button:enabled')).toHaveCount(0);
  await expect(quick).toHaveAttribute('data-qbank-collapse','closed');
  await expect.poll(async()=>Math.round((await quick.boundingBox())?.height??0)).toBe(0);
  await expect.poll(async()=>(await scroll.boundingBox()).height).toBeGreaterThan(beforeHeight+20);
  await button(page,'记得').click();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await expect(quick).toHaveAttribute('data-qbank-collapse','open');
  const submit=quick.getByRole('button',{name:'快捷提交答案'});
  await expect(submit).toBeDisabled();
  await button(page,'一键全选').click();
  await expect(quick.getByRole('button',{pressed:true})).toHaveCount(3);
  await expect(page.locator('[data-quiz-option][data-qbank-option-result="selected"]')).toHaveCount(3);
  await quick.getByRole('button',{name:'快捷取消全选'}).click();
  await expect(submit).toBeDisabled();
  await choose('正确选项丙');
  await expect(quick).toHaveAttribute('data-qbank-collapse','open');
  await expect(page.getByRole('button',{name:/正确选项丙/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/正确选项丁/}).click();
  await expect(quick.getByRole('button',{pressed:true})).toHaveCount(2);
  await submit.click();
  await expect(page.locator('[data-quiz-option][data-qbank-option-result="correct"]')).toHaveCount(2);
  await expect(quick.locator('button:enabled')).toHaveCount(0);
  await expect(quick).toHaveAttribute('data-qbank-collapse','closed');
  await expect.poll(async()=>Math.round((await quick.boundingBox())?.height??0)).toBe(0);
  await button(page,'记得').click();
  expect(await page.evaluate(()=>window.__learningAttempts.map(a=>a.personalCorrect))).toEqual([true,true]);
});

test('ordinary mobile quiz quick card synchronizes choices and is hidden in memorize and desktop layouts',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(url+'?wide-quiz=1&mobile-layout=1');
  const quick=page.getByTestId('mobile-quick-answers');
  await quick.getByRole('button',{name:'快捷选择 A',exact:true}).click();
  await expect(page.locator('[data-quiz-option][data-qbank-option-result="correct"]')).toHaveCount(1);
  await expect(quick.locator('button:enabled')).toHaveCount(0);
  await expect(quick).toHaveAttribute('data-qbank-collapse','closed');
  await expect.poll(async()=>Math.round((await quick.boundingBox())?.height??0)).toBe(0);
  await button(page,'下一题').click();
  await expect(page.getByRole('heading',{name:'测试多选：第二题'})).toBeVisible();
  await expect(quick).toHaveAttribute('data-qbank-collapse','open');
  await quick.getByRole('button',{name:'快捷选择 A',exact:true}).click();
  await quick.getByRole('button',{name:'快捷全选'}).click();
  await expect(page.locator('[data-quiz-option][data-qbank-option-result="selected"]')).toHaveCount(3);
  await button(page,'取消全选').click();
  await expect(quick.getByRole('button',{pressed:true})).toHaveCount(0);
  await quick.getByRole('button',{name:'快捷选择 A',exact:true}).click();
  await expect(quick).toHaveAttribute('data-qbank-collapse','open');
  await page.getByRole('button',{name:/正确选项丁/}).click();
  await expect(quick.getByRole('button',{pressed:true})).toHaveCount(2);
  await quick.getByRole('button',{name:'快捷提交答案'}).click();
  await expect(page.locator('[data-quiz-option][data-qbank-option-result="correct"]')).toHaveCount(2);
  await expect(quick).toHaveAttribute('data-qbank-collapse','closed');
  await expect.poll(async()=>Math.round((await quick.boundingBox())?.height??0)).toBe(0);
  await page.setViewportSize({width:1280,height:800});
  await expect(quick).toBeHidden();
  await page.setViewportSize({width:390,height:844});
  await page.goto(url+'?wide-quiz=memorize&mobile-layout=1');
  await expect(quick).toHaveCount(0);
});

test('私有题库完整速览复用目录、设置与按需正文读取，支持跨越试用题量和阅读位置记忆',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(url+'?browse=1&private-browse=1&large=1');
  const browse=page.getByTestId('bank-browse');
  await expect(browse).toHaveAttribute('data-private-browse','true');
  const directory=page.locator('#browse-directory');
  await expect(directory).toBeVisible();
  await expect(page.locator('#browse-settings')).toBeVisible();
  await expect(directory.getByRole('button',{name:'第 100 题',exact:true})).toHaveCount(1);
  await expect(page.getByText('测试单选：首题',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>new Set(window.__privateBrowseReads).size)).toBeLessThan(100);
  await directory.getByRole('spinbutton',{name:'跳转题号'}).fill('80');
  await directory.getByRole('button',{name:'跳转',exact:true}).click();
  await expect(page.getByText('测试题 80',{exact:true})).toBeVisible();
  await expect(directory.getByRole('button',{name:'第 80 题',exact:true})).toHaveAttribute('aria-current','true');
  await page.reload();
  await expect(directory.getByRole('button',{name:/继续第 80 题/})).toBeVisible();
  await page.getByRole('combobox',{name:'筛选题型'}).selectOption('multiple');
  await expect(directory.getByRole('button',{name:'第 2 题',exact:true})).toHaveCount(1);
  await expect(directory.getByRole('button',{name:'第 100 题',exact:true})).toHaveCount(0);
  await page.setViewportSize({width:390,height:844});
  await expect(directory).toBeHidden();
  await page.getByRole('button',{name:'题目目录',exact:true}).click();
  await expect(directory).toBeVisible();
  await page.getByRole('button',{name:'关闭目录',exact:true}).click();
  await page.getByRole('button',{name:'筛选与阅读设置',exact:true}).click();
  await expect(page.locator('#browse-settings')).toBeVisible();
});
