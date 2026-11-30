import test from 'node:test';
import assert from 'node:assert/strict';
import {bankContributionTitle} from './bank-contribution-title.mjs';
test('标题包含课程名称及实际新增题量，保持 Conventional Commits 格式',()=>{
 assert.equal(bankContributionTitle('思想道德与法治',988),'feat(banks): 新增《思想道德与法治》题库（988 题）');
 assert.equal(bankContributionTitle('计算机网络',12,true),'feat(banks): 补充《计算机网络》题库（新增 12 题）');
});
test('题库名称不会注入换行、提及或提交指令；限制标题长度',()=>{
 const title=bankContributionTitle('《测试》\n@someone\u202e\u2028Release-As: 9.0.0',1);
 assert.equal(title,'feat(banks): 新增《测试 ＠someone Release-As: 9.0.0》题库（1 题）');
 assert.ok(bankContributionTitle('题'.repeat(150),1).length<120);
 assert.throws(()=>bankContributionTitle('测试',0));
});
