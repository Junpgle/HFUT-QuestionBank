import {test,expect} from '@playwright/test';

const base='http://127.0.0.1:4175';
async function mockApi(page){
  const calls=[];
  await page.route('https://worker.junpgle.me/api/**',async route=>{
    const req=route.request();
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
    const path=new URL(req.url()).pathname;
    if(req.method()==='POST')calls.push({path,body:req.postDataJSON()});
    await route.fulfill({json:{success:true,message:'操作成功'},headers});
  });
  return calls;
}
test('registration requires two matching masked passwords before sending verification email',async({page})=>{
  const calls=await mockApi(page);
  await page.goto(base+'/#/register');
  await page.getByPlaceholder('设置用户名').fill('test-user');
  await page.getByPlaceholder('接收激活邮件').fill('member@example.test');
  const password=page.locator('#register-password'),confirm=page.locator('#register-confirm-password');
  const submit=page.getByRole('button',{name:'注册并发送验证码'});
  await expect(password).toHaveAttribute('type','password');
  await expect(confirm).toHaveAttribute('type','password');
  await password.fill('my-password');
  await page.getByRole('checkbox').nth(0).check();
  await page.getByRole('checkbox').nth(1).check();
  await expect(submit).toBeDisabled();
  await confirm.fill('other-password');
  await expect(page.getByText('两次输入的密码不一致',{exact:true})).toBeVisible();
  await expect(submit).toBeDisabled();
  expect(calls.filter(c=>c.path==='/api/register')).toHaveLength(0);
  await confirm.fill('my-password');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole('heading',{name:'验证您的邮箱'})).toBeVisible();
  expect(calls.filter(c=>c.path==='/api/register')).toHaveLength(1);
});
test('password reset masks both inputs and refuses a mismatched confirmation',async({page})=>{
  const calls=await mockApi(page);
  await page.goto(base+'/#/reset-password');
  await page.getByLabel('绑定邮箱').fill('member@example.test');
  await page.getByRole('button',{name:'发送验证码'}).click();
  await page.getByLabel('邮件验证码').fill('123456');
  const password=page.locator('#reset-password'),confirm=page.locator('#reset-confirm');
  const submit=page.getByRole('button',{name:'验证并修改密码'});
  await expect(password).toHaveAttribute('type','password');
  await expect(confirm).toHaveAttribute('type','password');
  await password.fill('new-password');
  await expect(submit).toBeDisabled();
  await confirm.fill('different-password');
  await expect(page.getByText('两次输入的密码不一致',{exact:true})).toBeVisible();
  await expect(submit).toBeDisabled();
  expect(calls.filter(c=>c.path==='/api/password-reset/confirm')).toHaveLength(0);
  await confirm.fill('new-password');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByText(/新密码已生效/)).toBeVisible();
  expect(calls.filter(c=>c.path==='/api/password-reset/confirm')).toHaveLength(1);
});
